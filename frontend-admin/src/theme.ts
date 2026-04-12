import { createTheme, MantineColorsTuple } from '@mantine/core'

// Palette principale admin (bleu nuit / rouge accent)
const adminBlue: MantineColorsTuple = [
  '#e8f0ff',
  '#c8d8f0',
  '#9db9e0',
  '#6f98d0',
  '#4a7cc3',
  '#3569b8',
  '#2a5ea8',
  '#1e4f94',
  '#144485',
  '#0f3460',
]

const accent: MantineColorsTuple = [
  '#ffe8ec',
  '#ffd0d7',
  '#ffa0ac',
  '#ff6e7e',
  '#fe4358',
  '#fe2840',
  '#ff1833',
  '#e40726',
  '#cb001f',
  '#b00017',
]

export const adminTheme = createTheme({
  // Couleurs personnalisées
  colors: {
    adminBlue,
    accent,
  },
  primaryColor: 'accent',
  primaryShade: 4,

  // Typographie
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  headings: {
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    fontWeight: '600',
  },

  // Bordures arrondies par défaut
  defaultRadius: 'sm',

  // Composants personnalisés
  components: {
    Button: {
      defaultProps: {
        size: 'sm',
      },
    },
    Table: {
      defaultProps: {
        striped: true,
        highlightOnHover: true,
        withTableBorder: true,
        withColumnBorders: false,
      },
    },
    Card: {
      defaultProps: {
        padding: 'lg',
        withBorder: true,
      },
    },
    Modal: {
      defaultProps: {
        centered: true,
      },
    },
    Select: {
      defaultProps: {
        size: 'sm',
      },
    },
    TextInput: {
      defaultProps: {
        size: 'sm',
      },
    },
  },
})
