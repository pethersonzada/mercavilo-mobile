import { fireEvent, render, screen } from '@testing-library/react-native';
import CatalogScreen from '../app/(tabs)/catalogo';
import { searchProducts } from '../src/features/catalog/api';
import { addShoppingItem } from '../src/features/lists/storage';

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ listId: '3' }),
  useRouter: () => ({ replace: jest.fn() }),
}));
jest.mock('../src/features/catalog/api', () => ({ searchProducts: jest.fn() }));
jest.mock('../src/features/lists/storage', () => ({ addShoppingItem: jest.fn() }));
jest.mock('../src/components/Screen', () => ({ Screen: 'View' }));
jest.mock('../src/theme/ThemeProvider', () => ({
  ...jest.requireActual('../src/theme/ThemeProvider'),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  useTheme: () => ({
    colors: jest.requireActual('../src/theme/ThemeProvider').light,
    isDark: false,
  }),
}));

const product = {
  id: 'feijao-1',
  name: 'Feijão branco',
  searchName: 'feijao branco',
  quantity: null,
  unit: null,
  category: null,
  brand: { name: 'Marca Teste' },
  barcodes: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  (searchProducts as jest.Mock).mockResolvedValue({
    items: [product],
    page: 1,
    limit: 30,
    hasMore: true,
  });
  (addShoppingItem as jest.Mock).mockResolvedValue(undefined);
});

test('searches a chosen variant once and saves the specific product in the target list', async () => {
  await render(<CatalogScreen />);
  await fireEvent.changeText(screen.getByTestId('catalog-search'), 'feijão');
  await fireEvent.press(screen.getByLabelText('Tipo Branco'));
  expect(searchProducts).toHaveBeenCalledTimes(1);
  expect(searchProducts).toHaveBeenCalledWith('feijão', 1, 'Branco', expect.anything());
  await fireEvent.press(screen.getByLabelText('Adicionar Feijão branco'));
  expect(addShoppingItem).toHaveBeenCalledWith(
    'Feijão Branco',
    'feijao-1',
    'Feijão Branco · Marca Teste',
    3,
  );
  await fireEvent.press(screen.getByLabelText('Próxima página'));
  expect(searchProducts).toHaveBeenCalledTimes(2);
  expect(searchProducts).toHaveBeenLastCalledWith('feijão', 2, 'Branco', expect.anything());
});

test('cancels a pending variant request when the query changes', async () => {
  (searchProducts as jest.Mock).mockImplementation(() => new Promise(() => {}));
  await render(<CatalogScreen />);
  await fireEvent.changeText(screen.getByTestId('catalog-search'), 'feijão');
  await fireEvent.press(screen.getByLabelText('Tipo Branco'));
  const signal = (searchProducts as jest.Mock).mock.calls[0]?.[3] as AbortSignal;
  expect(signal.aborted).toBe(false);
  await fireEvent.changeText(screen.getByTestId('catalog-search'), 'arroz');
  expect(signal.aborted).toBe(true);
  expect(searchProducts).toHaveBeenCalledTimes(1);
});
