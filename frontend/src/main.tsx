import React from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { playerTheme } from './theme'
import App from './App'

import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './styles.css'

const root = createRoot(document.getElementById('root')!)
root.render(
  <MantineProvider theme={playerTheme} defaultColorScheme="dark">
    <Notifications position="top-right" />
    <App />
  </MantineProvider>
)
