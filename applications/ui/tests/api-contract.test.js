import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, unwrapItem, unwrapList, unwrapPage } from '../src/services/api.js';
import { getUserErrorMessage } from '../src/lib/error-messages.js';
import { DEMO_CREDENTIALS, DEFAULT_DEMO_PASSWORD } from '../src/constants/index.js';

describe('services/api envelope helpers & demo credentials', () => {
  test('unwrapItem, unwrapList, unwrapPage handle standard 6-key envelope', () => {
    const itemRes = { data: { success: true, message: 'OK', data: { id: 'abc', name: 'Steam Wagon' }, meta: null, error: null, requestId: 'req_1' } };
    assert.deepEqual(unwrapItem(itemRes), { id: 'abc', name: 'Steam Wagon' });

    const pageRes = {
      data: {
        success: true,
        message: 'OK',
        data: [{ id: '1' }, { id: '2' }],
        meta: { pagination: { page: 1, limit: 20, total: 2, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
        error: null,
        requestId: 'req_2',
      },
    };
    assert.deepEqual(unwrapList(pageRes), [{ id: '1' }, { id: '2' }]);
    assert.equal(unwrapPage(pageRes).pagination.total, 2);
  });

  test('ApiError and getUserErrorMessage resolve friendly error text', () => {
    const err = new ApiError('FORBIDDEN', 'Insufficient role', 403, 'req_3');
    assert.equal(getUserErrorMessage(err), 'Insufficient role');
    const internal = new ApiError('INTERNAL_ERROR', 'boom', 500, 'req_4');
    assert.match(getUserErrorMessage(internal), /unexpected server error/i);
  });

  test('includes all 5 mandatory default users with password 123', () => {
    const emails = DEMO_CREDENTIALS.map((c) => c.email);
    for (const required of ['vincent@owner.com', 'admin@mail.com', 'tests@mail.com', 'dino@mail.com', 'dina@mail.com']) {
      assert.ok(emails.includes(required), `Missing ${required}`);
    }
    assert.equal(DEFAULT_DEMO_PASSWORD, '123');
  });
});
