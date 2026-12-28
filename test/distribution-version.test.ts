import app from '../app.json';

describe('versão Android de distribuição', () => {
  it('identifica o protótipo offline como versão 0.1.7', () => {
    expect(app.expo.version).toBe('0.1.7');
    expect(app.expo.android.versionCode).toBe(8);
  });

  it('preserva o identificador Android entre atualizações', () => {
    expect(app.expo.android.package).toBe('br.com.mercavilo.mobile');
  });
});
