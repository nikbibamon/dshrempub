#!/usr/bin/env python3
"""Build a reproducible VSIX without npm, network access or a previous archive.

Usage: python3 scripts/package_vsix.py --output /volume/path/release.vsix
Creates release.vsix and release.vsix.sha256.json; refuses existing outputs.
Packages tracked extension runtime files only. Commit new runtime files first.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
import zipfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def build(repo, output):
    dirty = subprocess.check_output(['git','-C',str(repo),'status','--porcelain=v1','--untracked-files=all'],text=True)
    if dirty:
        raise ValueError('Dirty source tree; commit all authorized source changes before building')
    commit = subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
    root = repo / "vscode"
    meta = json.loads(subprocess.check_output(['git','-C',str(repo),'show',commit+':vscode/package.json']))
    tags = subprocess.check_output(['git','-C',str(repo),'tag','--points-at',commit],text=True).splitlines()
    release_tag = 'tvijo-v' + meta['version']
    if not any(tag==release_tag or tag.startswith(release_tag+'-candidate.') for tag in tags):
        raise ValueError('Source HEAD must have its exact version release/candidate tag')
    if meta.get("dependencies"):
        raise ValueError("Runtime npm dependencies require an explicit packaging design")
    tracked = subprocess.check_output(
        ["git", "-C", str(repo), "ls-tree", "-r", "--name-only", "-z", commit, "--", "vscode"]
    ).decode().split("\0")
    files = {}
    for name in sorted(filter(None, tracked)):
        rel = Path(name).relative_to("vscode")
        allowed = (
            rel.as_posix() in {
                "package.json", "extension.js", "workspace.js",
                "README.md", "CHANGELOG.md", "PRIVACY.md",
                "package.nls.json", "package.nls.ru.json", "package.nls.uk.json", "settings.example.json",
                "media/learning-guide.html", "SETTINGS-PROFILES.md",
            }
            or (rel.parts[0] == "lib" and rel.suffix == ".js")
            or rel.as_posix() == "lib/settings-contract.json"
            or (rel.parts[0] == "media" and rel.suffix in {".svg", ".png", ".jpg"})
        )
        if not allowed:
            continue
        source = repo / name
        if source.is_symlink() or not source.resolve().is_relative_to(root.resolve()):
            raise ValueError(f"Unsafe source: {name}")
        files["extension/" + rel.as_posix()] = subprocess.check_output(['git','-C',str(repo),'show',commit+':'+name])
    # The Marketplace Overview is README.md frozen into this version: it must announce this
    # version, not an older one (0.10.14 stayed on the page while 0.10.20 was live).
    readme = files["extension/README.md"].decode() if "extension/README.md" in files else ""
    version = meta["version"]
    if f"## What's new in {version}" not in readme or f"Version {version}. " not in readme:
        raise ValueError(
            f"README.md does not announce {version}; run: node vscode/scripts/sync-readme.cjs")
    for name in ["package.json", "extension.js", "workspace.js", "README.md",
                 "media/tvijo.svg"]:
        if "extension/" + name not in files:
            raise ValueError(f"Required tracked file missing: {name}")
    for container in meta.get("contributes", {}).get("viewsContainers", {}).values():
        for view in container:
            if "extension/" + view["icon"] not in files:
                raise ValueError("View icon missing from package")

    namespace = "http://schemas.microsoft.com/developer/vsx-schema/2011"
    ET.register_namespace("", namespace)
    def node(parent, tag, attributes=None, text=None):
        value = ET.SubElement(parent, f"{{{namespace}}}{tag}", attributes or {})
        value.text = text
        return value
    manifest = ET.Element(f"{{{namespace}}}PackageManifest", {"Version": "2.0.0"})
    metadata = node(manifest, "Metadata")
    node(metadata, "Identity", {
        "Language": "en-US", "Id": meta["name"], "Version": meta["version"],
        "Publisher": meta["publisher"],
    })
    node(metadata, "DisplayName", text=meta["displayName"])
    node(metadata, "Description", text=meta["description"])
    node(metadata, "Categories", text=",".join(meta.get("categories", [])))
    # The Marketplace reads visibility from the manifest; without "Public" an upload of this
    # already public extension is rejected as an attempt to make it private.
    node(metadata, "GalleryFlags", text="Public Preview" if meta.get("preview") else "Public")
    properties = node(metadata, "Properties")
    for key, value in {
        "Microsoft.VisualStudio.Code.Engine": meta["engines"]["vscode"],
        "Microsoft.VisualStudio.Code.ExecutesCode": "true",
        "Microsoft.VisualStudio.Code.ExtensionKind": ",".join(meta.get("extensionKind", ["workspace"])),
    }.items():
        node(properties, "Property", {"Id": key, "Value": value})
    installation = node(manifest, "Installation")
    node(installation, "InstallationTarget", {"Id": "Microsoft.VisualStudio.Code"})
    node(manifest, "Dependencies")
    assets = node(manifest, "Assets")
    for kind, path in {
        "Microsoft.VisualStudio.Code.Manifest": "package.json",
        "Microsoft.VisualStudio.Services.Content.Details": "README.md",
        "Microsoft.VisualStudio.Services.Content.Changelog": "CHANGELOG.md",
    }.items():
        if "extension/" + path in files:
            node(assets, "Asset", {
                "Type": kind, "Path": "extension/" + path, "Addressable": "true",
            })
    files["extension.vsixmanifest"] = ET.tostring(manifest, encoding="utf-8", xml_declaration=True)
    types = ET.Element("Types", {
        "xmlns": "http://schemas.openxmlformats.org/package/2006/content-types",
    })
    for suffix, mime in {
        "js": "application/javascript", "json": "application/json",
        "md": "text/markdown", "svg": "image/svg+xml", "png": "image/png",
        "jpg": "image/jpeg", "html": "text/html", "vsixmanifest": "text/xml",
    }.items():
        ET.SubElement(types, "Default", {"Extension": suffix, "ContentType": mime})
    files["[Content_Types].xml"] = ET.tostring(types, encoding="utf-8", xml_declaration=True)
    info = {'schema':1,'version':meta['version'],'commit':commit,
            'hash_scope':'Every VSIX member except BUILD_INFO.json itself (self-reference excluded)',
            'files':{name:digest(data) for name,data in sorted(files.items())}}
    files['extension/BUILD_INFO.json'] = (json.dumps(info,indent=2,sort_keys=True)+'\n').encode()
    receipt = output.with_name(output.name + ".sha256.json")
    if output.exists() or receipt.exists():
        raise FileExistsError("Output or hash manifest already exists")
    if subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()!=commit or subprocess.check_output(['git','-C',str(repo),'status','--porcelain=v1','--untracked-files=all'],text=True):
        raise ValueError('Source changed during build; artifact creation refused')
    # ZIP_STORED avoids compression-library differences; source bytes and metadata
    # alone determine the archive. A filesystem timestamp never enters the build.
    with output.open("xb") as target:
        with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_STORED) as archive:
            for name, data in sorted(files.items()):
                info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data)
    result = {
        "version": meta["version"], "sha256": digest(output.read_bytes()),
        "files": {name: digest(data) for name, data in sorted(files.items())},
    }
    with receipt.open("x") as target:
        target.write(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    result = build(Path(__file__).resolve().parents[1], args.output)
    print(json.dumps({"version": result["version"], "sha256": result["sha256"]}))
