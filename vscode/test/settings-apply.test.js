'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { blockedByWorkspace, drifted, applyWithRollback } = require('../lib/settings-apply');

test('workspace overrides block a profile instead of silently winning', () => {
  const inspected = {
    'tvijo.agentMaxSteps': { globalValue: 60, workspaceValue: 30 },
    'tvijo.agentBudgetUsd': { globalValue: 2 },
    'tvijo.agentAutoRun': { workspaceFolderValue: true },
  };
  assert.deepEqual(blockedByWorkspace([{ key: 'tvijo.agentMaxSteps' }, { key: 'tvijo.agentBudgetUsd' }, { key: 'tvijo.agentAutoRun' }], key => inspected[key]), ['tvijo.agentMaxSteps', 'tvijo.agentAutoRun']);
});

test('a value edited after the preview aborts the whole plan', () => {
  const changes = [{ key: 'tvijo.agentMaxSteps', previous: 60, value: 30 }, { key: 'tvijo.agentBudgetUsd', previous: 2, value: 1 }];
  assert.deepEqual(drifted(changes, { 'tvijo.agentMaxSteps': 60, 'tvijo.agentBudgetUsd': 2 }), []);
  assert.deepEqual(drifted(changes, { 'tvijo.agentMaxSteps': 45, 'tvijo.agentBudgetUsd': 2 }), ['tvijo.agentMaxSteps']);
  // A key absent from the approved preview is not a drift signal.
  assert.deepEqual(drifted(changes, {}), []);
});

test('apply writes in order through one queue and reports undo entries', async () => {
  const writes = [];
  const applied = await applyWithRollback(
    [{ key: 'tvijo.agentMaxSteps', previous: 60, value: 30 }, { key: 'tvijo.agentBudgetUsd', previous: undefined, value: 1 }],
    { update: async (key, value) => { writes.push([key, value]); }, serialize: work => work() },
  );
  assert.deepEqual(writes, [['tvijo.agentMaxSteps', 30], ['tvijo.agentBudgetUsd', 1]]);
  assert.deepEqual(applied, [
    { key: 'tvijo.agentMaxSteps', previous: 60, applied: 30 },
    { key: 'tvijo.agentBudgetUsd', previous: undefined, applied: 1 },
  ]);
});

test('a partial failure rolls back only its own writes and rethrows', async () => {
  const writes = [];
  let calls = 0;
  await assert.rejects(
    applyWithRollback(
      [
        { key: 'tvijo.agentMaxSteps', previous: 60, value: 30 },
        { key: 'tvijo.agentBudgetUsd', previous: 2, value: 1 },
        { key: 'tvijo.agentAutoRun', previous: false, value: true },
      ],
      {
        serialize: work => work(),
        update: async (key, value) => {
          calls += 1;
          if (calls === 3) throw new Error('write refused');
          writes.push([key, value]);
        },
      },
    ),
    error => {
      assert.equal(error.message, 'write refused');
      assert.equal(error.rolledBack, 2);
      return true;
    },
  );
  assert.deepEqual(writes, [
    ['tvijo.agentMaxSteps', 30], ['tvijo.agentBudgetUsd', 1],
    ['tvijo.agentBudgetUsd', 2], ['tvijo.agentMaxSteps', 60],
  ]);
});

test('a lost serialization response never leaves later writes unordered', async () => {
  const order = [];
  const queue = [];
  const serialize = work => {
    const result = (queue.at(-1) || Promise.resolve()).then(work);
    queue.push(result.catch(() => {}));
    return result;
  };
  const update = async (key, value) => {
    await new Promise(resolve => setTimeout(resolve, key === 'tvijo.agentMaxSteps' ? 5 : 0));
    order.push([key, value]);
  };
  await Promise.all([
    applyWithRollback([{ key: 'tvijo.agentMaxSteps', previous: 60, value: 30 }], { update, serialize }),
    applyWithRollback([{ key: 'tvijo.agentBudgetUsd', previous: 2, value: 1 }], { update, serialize }),
  ]);
  assert.deepEqual(order, [['tvijo.agentMaxSteps', 30], ['tvijo.agentBudgetUsd', 1]]);
});
