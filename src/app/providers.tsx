'use client'

import type { ReactNode } from 'react'
import { ChakraProvider, extendTheme } from '@chakra-ui/react'
import baseTheme from '../theme'

const theme = extendTheme(baseTheme, {
  styles: {
    global: {
      body: {
        bg: 'gray.50',
        color: 'gray.900',
      },
    },
  },
  components: {
    Button: {
      baseStyle: {
        borderRadius: 'xl',
      },
    },
    Card: {
      baseStyle: {
        container: {
          borderRadius: 'xl',
          boxShadow: 'sm',
        },
      },
    },
  },
})

export function Providers({ children }: { children: ReactNode }) {
  return <ChakraProvider theme={theme}>{children}</ChakraProvider>
}
