import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

it('navega entre as rotas iniciais em um roteador de teste', async () => {
  await renderRouter(['index', 'listas', 'catalogo', 'historico', 'configuracoes']);
  expect(screen).toHavePathname('/');
  await testRouter.push('/listas');
  expect(screen).toHavePathname('/listas');
  await testRouter.push('/catalogo');
  expect(screen).toHavePathname('/catalogo');
});
