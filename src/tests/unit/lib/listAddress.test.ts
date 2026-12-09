import { describe, expect, it } from 'vitest';
import {
  changeListAddress,
  defaultListAddress,
  readListAddress,
} from '@/lib/listAddress';

describe('readListAddress', () => {
  it.each([
    ['newest first on page 1 by default', {}, { order: 'newest', page: 1 }],
    ['an order', { sort: 'oldest' }, { order: 'oldest', page: 1 }],
    ['a page', { page: '2' }, { order: 'newest', page: 2 }],
    ['the last page', { page: '3' }, { order: 'newest', page: 3 }],
    [
      'an order and a page',
      { sort: 'jyutping-desc', page: '2' },
      { order: 'jyutping-desc', page: 2 },
    ],
    [
      'newest first for an unknown order',
      { sort: 'searchJyutping' },
      { order: 'newest', page: 1 },
    ],
    [
      'newest first for an order given twice',
      { sort: ['oldest', 'oldest'] },
      { order: 'newest', page: 1 },
    ],
    [
      'page 1 for a page that is too high',
      { page: '4' },
      { order: 'newest', page: 1 },
    ],
    [
      'page 1 for a page that is not a number',
      { page: 'x' },
      { order: 'newest', page: 1 },
    ],
    [
      'page 1 for a page that is not whole',
      { page: '1.5' },
      { order: 'newest', page: 1 },
    ],
    [
      'page 1 for a negative page',
      { page: '-1' },
      { order: 'newest', page: 1 },
    ],
    ['page 1 for page 0', { page: '0' }, { order: 'newest', page: 1 }],
    ['page 1 for an empty page', { page: '' }, { order: 'newest', page: 1 }],
  ])('should read %s', (_, query, address) => {
    expect(readListAddress(query, 3)).toEqual(address);
  });

  it('should read page 1 of a list without entries', () => {
    expect(readListAddress({}, 0)).toEqual(defaultListAddress);
  });
});

describe('changeListAddress', () => {
  it.each([
    ['record an order', {}, { order: 'oldest' }, { sort: 'oldest' }],
    [
      'go back to page 1 for a new order',
      { sort: 'oldest', page: '3' },
      { order: 'jyutping-asc' },
      { sort: 'jyutping-asc' },
    ],
    [
      'go back to page 1 for the same order',
      { sort: 'oldest', page: '3' },
      { order: 'oldest' },
      { sort: 'oldest' },
    ],
    [
      'leave out the default order',
      { sort: 'oldest', page: '2' },
      { order: 'newest' },
      {},
    ],
    ['record a page', {}, { page: 3 }, { page: 3 }],
    [
      'keep the order for a page',
      { sort: 'oldest' },
      { page: 2 },
      { sort: 'oldest', page: 2 },
    ],
    ['leave out page 1', { page: '3' }, { page: 1 }, {}],
    [
      'leave out an unknown order for a page',
      { sort: 'searchJyutping' },
      { page: 2 },
      { page: 2 },
    ],
    [
      'keep what is not the order or the page',
      { ref: 'home', page: '2' },
      { order: 'oldest' },
      { ref: 'home', sort: 'oldest' },
    ],
  ] as const)('should %s', (_, query, change, expected) => {
    // Strict, because an undefined value would end up in the address as `page=`
    expect(changeListAddress(query, 3, change)).toStrictEqual(expected);
  });

  it.each([
    ['the current page', { page: '2' }, 2],
    ['page 1 of an address without a page', {}, 1],
    ['a page that is too high', {}, 4],
    ['page 0', { page: '2' }, 0],
    ['a page that is not whole', {}, 1.5],
  ])('should change nothing for %s', (_, query, page) => {
    expect(changeListAddress(query, 3, { page })).toBeNull();
  });

  it('should not change the query it is given', () => {
    const query = { sort: 'oldest', page: '2' };
    changeListAddress(query, 3, { page: 3 });
    expect(query).toEqual({ sort: 'oldest', page: '2' });
  });
});
