import { createTheme, type MantineColorsTuple } from '@mantine/core'

/* Palette dorée médiévale — couleur principale du jeu */
const gold: MantineColorsTuple = [
  '#fef5e6',
  '#fce8c5',
  '#f8d8a0',
  '#f0c683',
  '#dfb36f',
  '#c99c58',
  '#b08444',
  '#8c6834',
  '#6a4e27',
  '#4a361b',
]

/* Palette menthe — couleur secondaire */
const mint: MantineColorsTuple = [
  '#e8faf7',
  '#c5f2ec',
  '#9ee8de',
  '#74dccf',
  '#53c8ba',
  '#41b0a3',
  '#349589',
  '#28766c',
  '#1d5950',
  '#133d37',
]

export const playerTheme = createTheme({
  primaryColor: 'gold',
  colors: { gold, mint },
  fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif",
  headings: { fontFamily: "'Rajdhani', 'Source Sans 3', sans-serif" },
  defaultRadius: 'md',
  components: {
    Button: { defaultProps: { size: 'sm' } },
    Paper: { defaultProps: { withBorder: true } },
  },
})
