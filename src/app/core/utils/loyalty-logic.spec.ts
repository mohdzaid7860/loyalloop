import {
  evaluateRewardRedemption,
  evaluateStampIssuance,
  extractTokenFromQrPayload,
  isDuplicateCustomerMobile,
  isValidMobileNumber,
  isValidQrTokenFormat,
  normalizeMobileNumber,
  remainingStampsCount
} from './loyalty-logic';

describe('LoyalLoop Critical Loyalty Business Logic', () => {
  describe('Mobile normalization & duplicate prevention', () => {
    it('should normalize formatted mobile numbers consistently', () => {
      expect(normalizeMobileNumber('+1 (555) 123-4567')).toBe('15551234567');
      expect(normalizeMobileNumber('1 555.123.4567')).toBe('15551234567');
      expect(normalizeMobileNumber('0044 7700 900077')).toBe('447700900077');
    });

    it('should reject invalid short phone numbers', () => {
      expect(isValidMobileNumber('12345')).toBeFalse();
      expect(isValidMobileNumber('+1 555 234 5678')).toBeTrue();
    });

    it('should detect duplicate customer mobile within same business', () => {
      const existing = [normalizeMobileNumber('+1 (555) 111-2222')];
      expect(isDuplicateCustomerMobile(existing, '1-555-111-2222')).toBeTrue();
      expect(isDuplicateCustomerMobile(existing, '+1 555 999 8888')).toBeFalse();
    });
  });

  describe('QR token validation & extraction', () => {
    const validToken = 'AbCdEfGhIjKlMnOpQrStUvWxYz123456';

    it('should validate opaque random tokens and reject short/guessable values', () => {
      expect(isValidQrTokenFormat(validToken)).toBeTrue();
      expect(isValidQrTokenFormat('12345')).toBeFalse();
      expect(isValidQrTokenFormat('user:john@example.com')).toBeFalse();
    });

    it('should extract token from full customer card URL or raw payload', () => {
      expect(extractTokenFromQrPayload(`https://loyalloop.app/card/${validToken}`)).toBe(validToken);
      expect(extractTokenFromQrPayload(`https://loyalloop.app/join/${validToken}`)).toBe(validToken);
      expect(extractTokenFromQrPayload(validToken)).toBe(validToken);
      expect(extractTokenFromQrPayload('https://evil.example/other/path')).toBeNull();
    });
  });

  describe('Stamp issuance, tenant isolation & 5-stamp reward unlocking', () => {
    it('should progress 0 → 1 → 2 → 3 → 4 → 5 and unlock reward on the 5th stamp', () => {
      let current = 0;
      let status: 'active' | 'reward_unlocked' = 'active';
      const usedKeys = new Set<string>();

      for (let i = 1; i <= 5; i++) {
        const key = `stamp_tx_0000000${i}`;
        const res = evaluateStampIssuance({
          currentStamps: current,
          requiredStamps: 5,
          cardStatus: status,
          cycleNumber: 1,
          actorRole: 'staff',
          actorBusinessId: 'biz-a',
          cardBusinessId: 'biz-a',
          idempotencyKey: key,
          processedKeys: usedKeys
        });

        expect(res.allowed).toBeTrue();
        expect(res.newStamps).toBe(i);
        usedKeys.add(key);
        current = res.newStamps;
        status = res.newStatus as 'active' | 'reward_unlocked';

        if (i < 5) {
          expect(res.rewardUnlocked).toBeFalse();
          expect(remainingStampsCount(current, 5)).toBe(5 - i);
        } else {
          expect(res.rewardUnlocked).toBeTrue();
          expect(res.newStatus).toBe('reward_unlocked');
          expect(remainingStampsCount(current, 5)).toBe(0);
        }
      }
    });

    it('should prevent duplicate stamps with identical idempotency key', () => {
      const used = new Set(['stamp_dup_key_12345']);
      const res = evaluateStampIssuance({
        currentStamps: 2,
        requiredStamps: 5,
        cardStatus: 'active',
        cycleNumber: 1,
        actorRole: 'staff',
        actorBusinessId: 'biz-a',
        cardBusinessId: 'biz-a',
        idempotencyKey: 'stamp_dup_key_12345',
        processedKeys: used
      });
      expect(res.allowed).toBeFalse();
      expect(res.duplicate).toBeTrue();
      expect(res.newStamps).toBe(2);
    });

    it('should block customers from issuing stamps themselves', () => {
      const res = evaluateStampIssuance({
        currentStamps: 1,
        requiredStamps: 5,
        cardStatus: 'active',
        cycleNumber: 1,
        actorRole: 'customer',
        actorBusinessId: null,
        cardBusinessId: 'biz-a',
        idempotencyKey: 'stamp_self_attempt_1',
        processedKeys: new Set()
      });
      expect(res.allowed).toBeFalse();
    });

    it('should enforce business data isolation against cross-tenant staff', () => {
      const res = evaluateStampIssuance({
        currentStamps: 1,
        requiredStamps: 5,
        cardStatus: 'active',
        cycleNumber: 1,
        actorRole: 'staff',
        actorBusinessId: 'biz-b',
        cardBusinessId: 'biz-a',
        idempotencyKey: 'stamp_cross_tenant_1',
        processedKeys: new Set()
      });
      expect(res.allowed).toBeFalse();
    });

    it('should prevent stamping past 5 while reward awaits redemption', () => {
      const res = evaluateStampIssuance({
        currentStamps: 5,
        requiredStamps: 5,
        cardStatus: 'reward_unlocked',
        cycleNumber: 1,
        actorRole: 'staff',
        actorBusinessId: 'biz-a',
        cardBusinessId: 'biz-a',
        idempotencyKey: 'stamp_after_unlock_1',
        processedKeys: new Set()
      });
      expect(res.allowed).toBeFalse();
    });
  });

  describe('Reward redemption & cycle reset', () => {
    it('should redeem unlocked reward, award 0 stamps, and reset to cycle 2 at 0/5', () => {
      const res = evaluateRewardRedemption('reward_unlocked', 5, 5, 1, 'unlocked', 'biz-a', 'biz-a', true);
      expect(res.allowed).toBeTrue();
      expect(res.newStamps).toBe(0);
      expect(res.stampsAwarded).toBe(0);
      expect(res.nextCycle).toBe(2);
      expect(res.newStatus).toBe('active');
    });

    it('should reject redeeming an already redeemed reward', () => {
      const res = evaluateRewardRedemption('active', 0, 5, 2, 'redeemed', 'biz-a', 'biz-a', true);
      expect(res.allowed).toBeFalse();
    });

    it('should reject unauthorized redemption by staff of another business', () => {
      const res = evaluateRewardRedemption('reward_unlocked', 5, 5, 1, 'unlocked', 'biz-b', 'biz-a', true);
      expect(res.allowed).toBeFalse();
    });
  });
});
