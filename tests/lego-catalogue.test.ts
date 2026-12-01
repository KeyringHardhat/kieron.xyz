import { describe, expect, it } from 'vitest';
import { parseCsv } from '../scripts/lego/catalogue';

describe('parseCsv', () => {
  it('reads plain rows', () => {
    expect(parseCsv('set_num,name,year\n10311-1,Orchid,2022\n')).toEqual([{ set_num: '10311-1', name: 'Orchid', year: '2022' }]);
  });

  it('handles quoted commas, escaped quotes and a missing final newline', () => {
    const rows = parseCsv('set_num,name\n1-1,"Castle, Large"\n2-1,"The ""Big"" One"');
    expect(rows.map((row) => row.name)).toEqual(['Castle, Large', 'The "Big" One']);
  });
});
