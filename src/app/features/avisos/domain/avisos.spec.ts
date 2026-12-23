import { chaveEmBytes } from './avisos';

describe('chaveEmBytes', () => {
  it('converte a chave base64url em bytes', () => {
    expect([...chaveEmBytes('AQID_w')]).toEqual([1, 2, 3, 255]);
  });
});
