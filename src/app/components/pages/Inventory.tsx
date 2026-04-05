import React, { useEffect, useState, useCallback } from 'react'
import {
  Box,
  VStack,
  Input,
  InputGroup,
  InputLeftElement,
  Icon,
  Text,
  Heading,
  SimpleGrid,
  Button,
  Flex,
} from '@chakra-ui/react'
import { SearchIcon, FilterIcon } from 'lucide-react'
import type { Toy } from '@/lib/mockData'
import { apiItemRowToToy, type ApiItemRow } from '@/lib/itemAdapter'
import { ToyCard } from '../ToyCard'

export function Inventory() {
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeFilters, setActiveFilters] = useState<string[]>([])
  const [availableTags, setAvailableTags] = useState<string[]>([])
  const [toys, setToys] = useState<Toy[]>([])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(t)
  }, [searchQuery])

  useEffect(() => {
    let cancelled = false
    void fetch('/api/toys/tags')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setAvailableTags(data as string[])
        }
      })
      .catch(() => {
        if (!cancelled) setAvailableTags([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const fetchToys = useCallback(async () => {
    const params = new URLSearchParams()
    if (activeFilters.length > 0) {
      params.set('tags', activeFilters.join(','))
    }
    if (debouncedSearch.trim()) {
      params.set('q', debouncedSearch.trim())
    }
    const qs = params.toString()
    const url = qs ? `/api/toys?${qs}` : '/api/toys'
    try {
      const res = await fetch(url)
      const rows = await res.json()
      setToys(
        Array.isArray(rows)
          ? (rows as ApiItemRow[]).map(apiItemRowToToy)
          : []
      )
    } catch {
      setToys([])
    }
  }, [activeFilters, debouncedSearch])

  useEffect(() => {
    void fetchToys()
  }, [fetchToys])

  const toggleTag = (tag: string) => {
    setActiveFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  const clearAll = () => {
    setActiveFilters([])
    setSearchQuery('')
  }

  return (
    <Box
      p={{
        base: 4,
        md: 8,
      }}
      maxW="1200px"
      mx="auto"
    >
      <VStack spacing={6} align="stretch">
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Heading size="lg" color="gray.800">
            Inventory
          </Heading>
          <Text color="gray.500" fontWeight="medium">
            {toys.length} toys found
          </Text>
        </Flex>

        <VStack
          spacing={4}
          align="stretch"
          bg="white"
          p={4}
          borderRadius="xl"
          shadow="sm"
        >
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={SearchIcon} color="gray.400" />
            </InputLeftElement>
            <Input
              placeholder="Search by name or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              bg="gray.50"
            />
          </InputGroup>

          <Flex
            overflowX="auto"
            pb={2}
            gap={2}
            sx={{
              '&::-webkit-scrollbar': {
                display: 'none',
              },
              scrollbarWidth: 'none',
            }}
          >
            <Button
              size="sm"
              borderRadius="full"
              variant={activeFilters.length === 0 ? 'solid' : 'outline'}
              colorScheme="blue"
              onClick={() => setActiveFilters([])}
              flexShrink={0}
            >
              All Tags
            </Button>
            {availableTags.map((tag) => (
              <Button
                key={tag}
                size="sm"
                borderRadius="full"
                variant={activeFilters.includes(tag) ? 'solid' : 'outline'}
                colorScheme="gray"
                onClick={() => toggleTag(tag)}
                flexShrink={0}
                bg={activeFilters.includes(tag) ? 'gray.800' : 'white'}
                color={activeFilters.includes(tag) ? 'white' : 'gray.700'}
                _hover={{
                  bg: activeFilters.includes(tag) ? 'gray.700' : 'gray.100',
                }}
              >
                {tag}
              </Button>
            ))}
            {activeFilters.length > 0 && (
              <Button
                size="sm"
                borderRadius="full"
                variant="ghost"
                colorScheme="red"
                onClick={clearAll}
                flexShrink={0}
              >
                Clear All
              </Button>
            )}
          </Flex>
        </VStack>

        {toys.length > 0 ? (
          <SimpleGrid
            columns={{
              base: 1,
              sm: 2,
              md: 3,
              lg: 4,
            }}
            spacing={4}
          >
            {toys.map((toy) => (
              <ToyCard key={toy.id} toy={toy} />
            ))}
          </SimpleGrid>
        ) : (
          <Flex
            direction="column"
            align="center"
            justify="center"
            py={12}
            color="gray.500"
          >
            <Icon as={FilterIcon} boxSize={12} mb={4} opacity={0.5} />
            <Text fontSize="lg" fontWeight="medium">
              No toys match your filters.
            </Text>
            <Button mt={4} variant="outline" onClick={clearAll}>
              Clear Filters
            </Button>
          </Flex>
        )}
      </VStack>
    </Box>
  )
}
