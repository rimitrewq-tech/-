import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_ACTIONS, ENEMY_DEFINITIONS } from './data/enemies';

describe('Enemy Mechanics & Skill Documentation Completeness', () => {
  const enemyEntries = Object.values(ENEMY_DEFINITIONS);
  const actionEntries = Object.values(BOSS_ACTIONS);

  it('documents mechanics and counterplay tips for all 14 enemies', () => {
    assert.equal(enemyEntries.length, 14, 'Expected 14 enemy definitions');
    for (const enemy of enemyEntries) {
      assert.ok(
        enemy.traitTitle && enemy.traitTitle.trim().length > 0,
        `${enemy.id} missing traitTitle`
      );
      assert.ok(
        enemy.traitSummary && enemy.traitSummary.trim().length >= 12,
        `${enemy.id} traitSummary too short`
      );
      assert.ok(
        Array.isArray(enemy.mechanics) && enemy.mechanics.length >= 2,
        `${enemy.id} should document at least 2 concrete mechanics`
      );
      for (const item of enemy.mechanics!) {
        assert.ok(item.name.trim().length > 0, `${enemy.id} mechanic missing name`);
        assert.ok(
          item.detail.trim().length >= 12,
          `${enemy.id} mechanic "${item.name}" detail too short`
        );
      }
      assert.ok(
        enemy.counterplayTip && enemy.counterplayTip.trim().length >= 12,
        `${enemy.id} missing counterplayTip`
      );
    }
  });

  it('ensures every enemy beat action has full name, concise shortName, and detailed description', () => {
    assert.ok(actionEntries.length >= 30);
    for (const act of actionEntries) {
      assert.ok(act.name.trim().length > 0, `${act.id} missing name`);
      assert.ok(
        act.shortName.trim().length > 0 && act.shortName.trim().length <= 8,
        `${act.id} shortName "${act.shortName}" should be 1..8 chars to display unclipped in timeline`
      );
      assert.ok(
        act.description.trim().length >= 8,
        `${act.id} description too short`
      );
    }
  });

  it('ensures all enemy patterns reference valid BOSS_ACTIONS entries', () => {
    for (const enemy of enemyEntries) {
      const allPatterns = [...enemy.patterns, ...(enemy.phase2Patterns ?? [])];
      assert.ok(allPatterns.length >= 2, `${enemy.id} should have at least 2 patterns`);
      for (const pat of allPatterns) {
        assert.equal(pat.beats.length, 4, `${enemy.id} pattern ${pat.name} must have 4 beats`);
        for (const beatId of pat.beats) {
          assert.ok(
            beatId in BOSS_ACTIONS,
            `${enemy.id} pattern ${pat.name} references unknown action ${beatId}`
          );
        }
      }
    }
  });
});
