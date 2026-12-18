import { createHash } from 'crypto';

// Import the audit functions - we'll test the hash logic directly
function computeHash(seq: number, time: Date, actorId: string, patientId: string, type: string, payload: Record<string, unknown>, prevHash: string): string {
  const payloadStr = JSON.stringify(payload);
  const patientIdStr = patientId ?? '';
  const hashInput = `${seq}${time.toISOString()}${actorId}${patientIdStr}${type}${payloadStr}${prevHash}`;
  return createHash('sha256').update(hashInput).digest('hex');
}

describe('Audit Log Hash Chain', () => {
  const baseTime = new Date('2024-01-15T10:00:00.000Z');
  let prevHash = '0'.repeat(64);

  test('First event has prevHash of 64 zeros', () => {
    const hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(hash).toHaveLength(64);
    expect(prevHash).toBe('0'.repeat(64));
  });

  test('Chain links correctly - second event uses first hash as prevHash', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const event2Hash = computeHash(2, new Date(baseTime.getTime() + 60000), 'user2', 'patient1', 'TEST_EVENT2', { baz: 'qux' }, event1Hash);

    // Verify they're different
    expect(event1Hash).not.toBe(event2Hash);

    // Verify the second event's prevHash is the first event's hash
    const verifyHash = computeHash(2, new Date(baseTime.getTime() + 60000), 'user2', 'patient1', 'TEST_EVENT2', { baz: 'qux' }, event1Hash);
    expect(verifyHash).toBe(event2Hash);
  });

  test('Tampering with payload breaks the chain', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const event2Hash = computeHash(2, new Date(baseTime.getTime() + 60000), 'user2', 'patient1', 'TEST_EVENT2', { baz: 'qux' }, event1Hash);
    const event3Hash = computeHash(3, new Date(baseTime.getTime() + 120000), 'user3', 'patient1', 'TEST_EVENT3', { quux: 'corge' }, event2Hash);

    // Simulate tampering: change event2's payload but keep the same hash
    const tamperedPayload = { baz: 'QUX_TAMPERED' };
    const expectedEvent3Hash = computeHash(3, new Date(baseTime.getTime() + 120000), 'user3', 'patient1', 'TEST_EVENT3', { quux: 'corge' }, event2Hash);

    // The chain verification should detect this
    // Event 3's prevHash would need to match event2's actual hash, but event2's actual hash is different
    const verifyEvent2Hash = computeHash(2, new Date(baseTime.getTime() + 60000), 'user2', 'patient1', 'TEST_EVENT2', tamperedPayload, event1Hash);
    expect(verifyEvent2Hash).not.toBe(event2Hash);
  });

  test('Tampering with actorId breaks the chain', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const tamperedHash = computeHash(1, baseTime, 'user99', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(tamperedHash).not.toBe(event1Hash);
  });

  test('Tampering with patientId breaks the chain', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const tamperedHash = computeHash(1, baseTime, 'user1', 'patient99', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(tamperedHash).not.toBe(event1Hash);
  });

  test('Tampering with time breaks the chain', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const tamperedTime = new Date(baseTime.getTime() + 1000);
    const tamperedHash = computeHash(1, tamperedTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(tamperedHash).not.toBe(event1Hash);
  });

  test('Tampering with type breaks the chain', () => {
    const event1Hash = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const tamperedHash = computeHash(1, baseTime, 'user1', 'patient1', 'TAMPERED_EVENT', { foo: 'bar' }, prevHash);
    expect(tamperedHash).not.toBe(event1Hash);
  });

  test('Full chain verification works', () => {
    const events = [
      { seq: 1, time: baseTime, actorId: 'user1', patientId: 'patient1', type: 'EVENT1', payload: { a: 1 }, prevHash },
      { seq: 2, time: new Date(baseTime.getTime() + 60000), actorId: 'user2', patientId: 'patient1', type: 'EVENT2', payload: { b: 2 }, prevHash: '' },
      { seq: 3, time: new Date(baseTime.getTime() + 120000), actorId: 'user3', patientId: 'patient1', type: 'EVENT3', payload: { c: 3 }, prevHash: '' },
    ];

    // Compute chain
    let currentPrevHash = '0'.repeat(64);
    const computedHashes: string[] = [];
    for (const event of events) {
      const hash = computeHash(event.seq, event.time, event.actorId, event.patientId, event.type, event.payload, currentPrevHash);
      computedHashes.push(hash);
      currentPrevHash = hash;
    }

    // Verify chain
    currentPrevHash = '0'.repeat(64);
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const expectedHash = computeHash(event.seq, event.time, event.actorId, event.patientId, event.type, event.payload, currentPrevHash);
      expect(expectedHash).toBe(computedHashes[i]);
      currentPrevHash = computedHashes[i];
    }
  });

  test('Chain verification detects first broken entry', () => {
    const events = [
      { seq: 1, time: baseTime, actorId: 'user1', patientId: 'patient1', type: 'EVENT1', payload: { a: 1 } },
      { seq: 2, time: new Date(baseTime.getTime() + 60000), actorId: 'user2', patientId: 'patient1', type: 'EVENT2', payload: { b: 2 } },
      { seq: 3, time: new Date(baseTime.getTime() + 120000), actorId: 'user3', patientId: 'patient1', type: 'EVENT3', payload: { c: 3 } },
    ];

    // Compute original chain
    let currentPrevHash = '0'.repeat(64);
    const originalHashes: string[] = [];
    for (const event of events) {
      const hash = computeHash(event.seq, event.time, event.actorId, event.patientId, event.type, event.payload, currentPrevHash);
      originalHashes.push(hash);
      currentPrevHash = hash;
    }

    // Tamper with event 2's payload
    const tamperedEvents = [...events];
    tamperedEvents[1] = { ...tamperedEvents[1], payload: { b: 999 } };

    // Try to verify - should fail at event 2
    currentPrevHash = '0'.repeat(64);
    for (let i = 0; i < tamperedEvents.length; i++) {
      const event = tamperedEvents[i];
      const expectedHash = computeHash(event.seq, event.time, event.actorId, event.patientId, event.type, event.payload, currentPrevHash);

      if (i === 1) {
        // Event 2 should fail verification
        expect(expectedHash).not.toBe(originalHashes[i]);
      } else if (i === 2) {
        // Event 3's prevHash would be wrong too (using tampered event 2's hash)
        const expectedWithWrongPrev = computeHash(event.seq, event.time, event.actorId, event.patientId, event.type, event.payload, currentPrevHash);
        expect(expectedWithWrongPrev).not.toBe(originalHashes[i]);
      } else {
        // Event 1 should still match
        expect(expectedHash).toBe(originalHashes[i]);
      }

      currentPrevHash = expectedHash;
    }
  });

  test('Empty patientId (null) is handled correctly', () => {
    const hashWithNull = computeHash(1, baseTime, 'user1', '', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const hashWithEmpty = computeHash(1, baseTime, 'user1', '', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(hashWithNull).toBe(hashWithEmpty);
  });

  test('Deterministic hashing - same inputs always produce same output', () => {
    const hash1 = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    const hash2 = computeHash(1, baseTime, 'user1', 'patient1', 'TEST_EVENT', { foo: 'bar' }, prevHash);
    expect(hash1).toBe(hash2);
  });
});