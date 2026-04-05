import React from 'react'
import {
  Box,
  Flex,
  Text,
  Icon,
  useBreakpointValue,
  VStack,
} from '@chakra-ui/react'
import { Link, useLocation } from 'react-router-dom'
import {
  HomeIcon,
  PackageIcon,
  CalendarIcon,
  BookOpenIcon,
  BarChart3Icon,
  SmileIcon,
} from 'lucide-react'

const navItems = [
  { name: 'Dashboard', path: '/', icon: HomeIcon },
  { name: 'Toys', path: '/toys', icon: PackageIcon },
  { name: 'Planner', path: '/planner', icon: CalendarIcon },
  { name: 'Journal', path: '/journal', icon: BookOpenIcon },
  { name: 'Insights', path: '/insights', icon: BarChart3Icon },
]

export function Navigation({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isMobile = useBreakpointValue({
    base: true,
    md: false,
  })

  return (
    <Flex h="100vh" w="100vw" overflow="hidden" bg="gray.50">
      {!isMobile && (
        <Box
          w="240px"
          bg="white"
          borderRight="1px"
          borderColor="gray.200"
          py={6}
          px={4}
          flexShrink={0}
        >
          <Flex align="center" mb={10} px={2}>
            <Icon as={SmileIcon} boxSize={6} color="blue.500" mr={2} />
            <Text fontSize="xl" fontWeight="bold" color="gray.800">
              PlayWise
            </Text>
          </Flex>
          <VStack align="stretch" spacing={2}>
            {navItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== '/' && location.pathname.startsWith(item.path))
              return (
                <Link key={item.name} to={item.path}>
                  <Flex
                    align="center"
                    p={3}
                    borderRadius="xl"
                    bg={isActive ? 'blue.50' : 'transparent'}
                    color={isActive ? 'blue.600' : 'gray.600'}
                    _hover={{
                      bg: isActive ? 'blue.50' : 'gray.50',
                    }}
                    transition="all 0.2s"
                  >
                    <Icon as={item.icon} boxSize={5} mr={3} />
                    <Text fontWeight={isActive ? '600' : '500'}>{item.name}</Text>
                  </Flex>
                </Link>
              )
            })}
          </VStack>
        </Box>
      )}

      <Flex flex={1} direction="column" overflow="hidden">
        {isMobile && (
          <Flex
            bg="white"
            px={4}
            py={3}
            borderBottom="1px"
            borderColor="gray.200"
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon as={SmileIcon} boxSize={5} color="blue.500" mr={2} />
            <Text fontSize="lg" fontWeight="bold" color="gray.800">
              PlayWise
            </Text>
          </Flex>
        )}

        <Box flex={1} overflowY="auto" pb={isMobile ? '80px' : 0}>
          {children}
        </Box>
      </Flex>

      {isMobile && (
        <Box
          position="fixed"
          bottom={0}
          left={0}
          right={0}
          bg="white"
          borderTop="1px"
          borderColor="gray.200"
          pb="env(safe-area-inset-bottom)"
          zIndex={10}
        >
          <Flex justify="space-around" align="center" h="64px">
            {navItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== '/' && location.pathname.startsWith(item.path))
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  style={{
                    flex: 1,
                  }}
                >
                  <VStack spacing={1} color={isActive ? 'blue.600' : 'gray.500'}>
                    <Icon as={item.icon} boxSize={5} />
                    <Text fontSize="xs" fontWeight={isActive ? '600' : '500'}>
                      {item.name}
                    </Text>
                  </VStack>
                </Link>
              )
            })}
          </Flex>
        </Box>
      )}
    </Flex>
  )
}
