import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Box,
  VStack,
  HStack,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Icon,
  Text,
  Heading,
  SimpleGrid,
  Card,
  CardBody,
  Badge,
  Button,
  Flex,
  IconButton,
  Spinner,
} from '@chakra-ui/react'
import {
  SearchIcon,
  SparklesIcon,
  ArrowRightIcon,
  ActivityIcon,
  CheckCircleIcon,
  PackageIcon,
  CalendarIcon,
} from 'lucide-react'
import type { Toy } from '@/lib/mockData'
import { apiItemRowToToy, type ApiItemRow } from '@/lib/itemAdapter'
import { ToyCard } from '../ToyCard'

const AI_KEYWORDS = [
  'what',
  'which',
  'how',
  'cloudy',
  'rainy',
  'tired',
  'hyper',
  'today',
  '?',
  'when',
  'suggest',
]

type InsightsSummary = {
  totalPlayMinutesThisWeek: number
  aacWordsThisWeek: string[]
  topToys: { title: string; use_count: number }[]
  neverUsedToys: { title: string }[]
}

export function Dashboard() {
  const [todaysPicks, setTodaysPicks] = useState<Toy[]>([])
  const [calmingPicks, setCalmingPicks] = useState<Toy[]>([])
  const [jointPicks, setJointPicks] = useState<Toy[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Toy[]>([])
  const [aiResult, setAiResult] = useState<{
    answer: string
    toyIds: string[]
  } | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [mentionedChips, setMentionedChips] = useState<
    { id: string; title: string }[]
  >([])
  const [insights, setInsights] = useState<InsightsSummary | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [today, calm, joint, ins] = await Promise.all([
          fetch('/api/toys?limit=10&sort=last_used').then((r) => r.json()),
          fetch('/api/toys?sensory_intensity=low&limit=10').then((r) =>
            r.json()
          ),
          fetch('/api/toys?child=both&limit=10').then((r) => r.json()),
          fetch('/api/insights').then((r) => r.json()),
        ])
        if (cancelled) return
        const mapRows = (rows: unknown) =>
          Array.isArray(rows)
            ? (rows as ApiItemRow[]).map(apiItemRowToToy)
            : []
        setTodaysPicks(mapRows(today))
        setCalmingPicks(mapRows(calm))
        setJointPicks(mapRows(joint))
        setInsights({
          totalPlayMinutesThisWeek: ins.totalPlayMinutesThisWeek ?? 0,
          aacWordsThisWeek: ins.aacWordsThisWeek ?? [],
          topToys: ins.topToys ?? [],
          neverUsedToys: ins.neverUsedToys ?? [],
        })
      } catch {
        if (!cancelled) {
          setTodaysPicks([])
          setCalmingPicks([])
          setJointPicks([])
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim()
    if (!q) {
      setSearchResults([])
      setAiResult(null)
      setMentionedChips([])
      setIsSearching(false)
      return
    }
    setIsSearching(true)
    const lower = q.toLowerCase()
    const useAi =
      AI_KEYWORDS.some((k) => (k === '?' ? q.includes('?') : lower.includes(k)))
    try {
      if (useAi) {
        const res = await fetch('/api/search/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q }),
        })
        const data = (await res.json()) as {
          answer?: string
          toyIds?: string[]
        }
        setAiResult({
          answer: data.answer ?? 'Search unavailable',
          toyIds: data.toyIds ?? [],
        })
        setSearchResults([])
        const chips: { id: string; title: string }[] = []
        for (const id of data.toyIds ?? []) {
          const tr = await fetch(`/api/toys/${encodeURIComponent(id)}`)
          if (tr.ok) {
            const row = (await tr.json()) as { title?: string }
            chips.push({ id, title: row.title ?? id })
          }
        }
        setMentionedChips(chips)
      } else {
        setAiResult(null)
        setMentionedChips([])
        const res = await fetch(
          `/api/toys?q=${encodeURIComponent(q)}`
        )
        const rows = await res.json()
        setSearchResults(
          Array.isArray(rows)
            ? (rows as ApiItemRow[]).map(apiItemRowToToy)
            : []
        )
      }
    } catch {
      setAiResult({ answer: 'Search unavailable', toyIds: [] })
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value)
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        void runSearch(value)
      }, 350)
    },
    [runSearch]
  )

  const isAiMode =
    !!searchQuery.trim() &&
    AI_KEYWORDS.some((k) =>
      k === '?' ? searchQuery.includes('?') : searchQuery.toLowerCase().includes(k)
    )

  return (
    <Box
      p={{
        base: 4,
        md: 8,
      }}
      maxW="1200px"
      mx="auto"
    >
      <VStack spacing={8} align="stretch">
        <VStack align="stretch" spacing={4}>
          <Heading size="lg" color="gray.800">
            Hi, Caregiver 👋
          </Heading>
          <Text color="gray.600">What are we playing today?</Text>

          <InputGroup size="lg">
            <InputLeftElement pointerEvents="none">
              <Icon
                as={isAiMode ? SparklesIcon : SearchIcon}
                color={isAiMode ? 'purple.500' : 'gray.400'}
              />
            </InputLeftElement>
            <Input
              placeholder="Search toys or ask a question..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              bg="white"
              boxShadow="sm"
              borderColor={isAiMode ? 'purple.300' : 'gray.200'}
              _focus={{
                borderColor: isAiMode ? 'purple.500' : 'blue.500',
                boxShadow: 'outline',
              }}
            />

            {searchQuery && (
              <InputRightElement>
                <IconButton
                  aria-label="Clear search"
                  icon={<Icon as={CheckCircleIcon} />}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery('')
                    setSearchResults([])
                    setAiResult(null)
                    setMentionedChips([])
                  }}
                />
              </InputRightElement>
            )}
          </InputGroup>
          {isSearching && (
            <HStack>
              <Spinner size="sm" />
              <Text fontSize="sm" color="gray.500">
                Searching…
              </Text>
            </HStack>
          )}
        </VStack>

        {aiResult && (
          <Card
            bg="purple.50"
            borderColor="purple.100"
            borderWidth="1px"
            shadow="sm"
          >
            <CardBody>
              <VStack align="start" spacing={3}>
                <HStack color="purple.700">
                  <Icon as={SparklesIcon} />
                  <Heading size="md">Play Assistant</Heading>
                </HStack>
                <Text color="gray.800" whiteSpace="pre-wrap">
                  {aiResult.answer}
                </Text>
                {mentionedChips.length > 0 && (
                  <Flex wrap="wrap" gap={2}>
                    {mentionedChips.map((c) => (
                      <Badge
                        key={c.id}
                        colorScheme="purple"
                        variant="solid"
                        px={2}
                        py={1}
                        borderRadius="md"
                      >
                        {c.title}
                      </Badge>
                    ))}
                  </Flex>
                )}
              </VStack>
            </CardBody>
          </Card>
        )}

        {!searchQuery && insights && (
          <SimpleGrid
            columns={{
              base: 2,
              md: 4,
            }}
            spacing={4}
          >
            <StatCard
              icon={ActivityIcon}
              label="Minutes This Week"
              value={insights.totalPlayMinutesThisWeek}
              color="green"
            />
            <StatCard
              icon={CheckCircleIcon}
              label="AAC Words (week)"
              value={insights.aacWordsThisWeek.length}
              color="purple"
            />
            <StatCard
              icon={PackageIcon}
              label="Top Toy Uses"
              value={insights.topToys[0]?.use_count ?? 0}
              color="blue"
            />
            <StatCard
              icon={CalendarIcon}
              label="Never Used (sample)"
              value={insights.neverUsedToys.length}
              color="orange"
            />
          </SimpleGrid>
        )}

        {searchQuery && !aiResult && searchResults.length > 0 && (
          <Box>
            <Heading size="md" mb={4} color="gray.800">
              Search Results ({searchResults.length})
            </Heading>
            <SimpleGrid
              columns={{
                base: 1,
                sm: 2,
                md: 3,
                lg: 4,
              }}
              spacing={4}
            >
              {searchResults.map((toy) => (
                <ToyCard key={toy.id} toy={toy} />
              ))}
            </SimpleGrid>
          </Box>
        )}

        {!searchQuery && (
          <>
            <Box>
              <HStack justify="space-between" mb={4}>
                <Heading size="md" color="gray.800">
                  Today&apos;s picks
                </Heading>
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<Icon as={ArrowRightIcon} size={16} />}
                  color="blue.600"
                >
                  View All
                </Button>
              </HStack>
              <Flex
                overflowX="auto"
                pb={4}
                gap={4}
                className="hide-scrollbar"
                sx={{
                  '&::-webkit-scrollbar': { display: 'none' },
                  scrollbarWidth: 'none',
                }}
              >
                {todaysPicks.map((toy) => (
                  <Box key={toy.id} minW="240px" maxW="280px" flexShrink={0}>
                    <ToyCard toy={toy} />
                  </Box>
                ))}
              </Flex>
            </Box>

            <Box>
              <Heading size="md" mb={4} color="gray.800">
                Calming (low sensory)
              </Heading>
              <Flex
                overflowX="auto"
                pb={4}
                gap={4}
                sx={{
                  '&::-webkit-scrollbar': { display: 'none' },
                  scrollbarWidth: 'none',
                }}
              >
                {calmingPicks.map((toy) => (
                  <Box key={toy.id} minW="240px" maxW="280px" flexShrink={0}>
                    <ToyCard toy={toy} />
                  </Box>
                ))}
              </Flex>
            </Box>

            <Box>
              <Heading size="md" mb={4} color="gray.800">
                Joint play
              </Heading>
              <SimpleGrid
                columns={{
                  base: 1,
                  sm: 2,
                  md: 3,
                  lg: 4,
                }}
                spacing={4}
              >
                {jointPicks.map((toy) => (
                  <ToyCard key={toy.id} toy={toy} />
                ))}
              </SimpleGrid>
            </Box>
          </>
        )}
      </VStack>
    </Box>
  )
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType
  label: string
  value: string | number
  color: string
}) {
  return (
    <Card bg="white" shadow="sm">
      <CardBody p={4}>
        <HStack spacing={3}>
          <Flex
            bg={`${color}.100`}
            p={2}
            borderRadius="lg"
            color={`${color}.600`}
          >
            <Icon as={icon} boxSize={5} />
          </Flex>
          <VStack align="start" spacing={0}>
            <Text fontSize="xs" color="gray.500" fontWeight="medium">
              {label}
            </Text>
            <Text fontSize="xl" fontWeight="bold" color="gray.800">
              {value}
            </Text>
          </VStack>
        </HStack>
      </CardBody>
    </Card>
  )
}
