import React, { useState, useEffect, useCallback } from 'react'
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Button,
  Card,
  CardBody,
  Icon,
  Image,
  Textarea,
  useToast,
  Checkbox,
  SimpleGrid,
} from '@chakra-ui/react'
import {
  StarIcon,
  CheckCircleIcon,
  SmileIcon,
  MehIcon,
  FrownIcon,
  CalendarIcon,
} from 'lucide-react'
import type { Toy } from '@/lib/mockData'
import {
  apiItemRowToToy,
  apiItemDetailToToy,
  type ApiItemRow,
  type ApiItemDetail,
} from '@/lib/itemAdapter'

type SessionLog = {
  id: number
  date: string
  duration_minutes: number | null
  kids_involved: string[] | null
  notes: string | null
  created_at: string
  toyNames: string[]
}

export function Journal() {
  const [catalogToys, setCatalogToys] = useState<Toy[]>([])
  const [selectedToys, setSelectedToys] = useState<string[]>([])
  const [rating, setRating] = useState(0)
  const [regulation, setRegulation] = useState<'Good' | 'Okay' | 'Hard' | null>(
    null
  )
  const [notes, setNotes] = useState('')
  const [selectedAac, setSelectedAac] = useState<string[]>([])
  const [availableAacWords, setAvailableAacWords] = useState<string[]>([])
  const [recentLogs, setRecentLogs] = useState<SessionLog[]>([])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    void fetch('/api/toys?limit=200')
      .then((r) => r.json())
      .then((rows) => {
        if (cancelled) return
        setCatalogToys(
          Array.isArray(rows)
            ? (rows as ApiItemRow[]).map(apiItemRowToToy)
            : []
        )
      })
      .catch(() => {
        if (!cancelled) setCatalogToys([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const loadSessions = useCallback(() => {
    void fetch('/api/sessions')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRecentLogs(data as SessionLog[])
        }
      })
      .catch(() => setRecentLogs([]))
  }, [])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  useEffect(() => {
    if (selectedToys.length === 0) {
      setAvailableAacWords([])
      return
    }
    let cancelled = false
    async function loadAac() {
      const words = new Set<string>()
      for (const id of selectedToys) {
        const r = await fetch(`/api/toys/${encodeURIComponent(id)}`)
        if (!r.ok) continue
        const d = (await r.json()) as ApiItemDetail
        const toy = apiItemDetailToToy(d)
        toy.aacWords.forEach((w) => words.add(w))
      }
      if (!cancelled) {
        setAvailableAacWords(Array.from(words))
      }
    }
    void loadAac()
    return () => {
      cancelled = true
    }
  }, [selectedToys])

  const toggleToy = (id: string) => {
    setSelectedToys((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const toggleAac = (word: string) => {
    setSelectedAac((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    )
  }

  const handleSave = async () => {
    if (selectedToys.length === 0) {
      toast({
        title: 'Please select at least one toy',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      })
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: new Date().toISOString().slice(0, 10),
          duration_minutes: null,
          kids_involved: ['Rishaan', 'Yashu'],
          notes: notes || null,
          item_ids: selectedToys.map((id) => parseInt(id, 10)),
          engagement_rating: rating || null,
          regulation_success: regulation,
          language_attempts:
            selectedAac.length > 0 ? selectedAac : null,
        }),
      })
      if (!res.ok) throw new Error('save failed')
      toast({
        title: 'Session saved!',
        status: 'success',
        duration: 3000,
        isClosable: true,
      })
      setSelectedToys([])
      setRating(0)
      setRegulation(null)
      setNotes('')
      setSelectedAac([])
      loadSessions()
    } catch {
      toast({
        title: 'Could not save session',
        status: 'error',
        duration: 3000,
        isClosable: true,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box p={4} maxW="container.md" mx="auto" pb={24}>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="lg" mb={2} color="gray.800">
            Log Session
          </Heading>
          <Text color="gray.600">
            Quickly record what you played and how it went.
          </Text>
        </Box>

        <Card variant="outline" bg="white" borderRadius="xl" shadow="sm">
          <CardBody>
            <VStack spacing={8} align="stretch">
              <Box>
                <Text fontWeight="600" mb={3}>
                  1. What did you play with?
                </Text>
                <HStack
                  overflowX="auto"
                  pb={4}
                  spacing={3}
                  sx={{
                    '&::-webkit-scrollbar': {
                      display: 'none',
                    },
                  }}
                >
                  {catalogToys.map((toy) => {
                    const isSelected = selectedToys.includes(toy.id)
                    return (
                      <Box
                        key={toy.id}
                        minW="100px"
                        maxW="100px"
                        cursor="pointer"
                        onClick={() => toggleToy(toy.id)}
                        position="relative"
                      >
                        <Box
                          borderRadius="lg"
                          overflow="hidden"
                          border="2px"
                          borderColor={isSelected ? 'blue.500' : 'transparent'}
                          position="relative"
                        >
                          <Image
                            src={toy.image}
                            alt={toy.name}
                            h="100px"
                            w="100px"
                            objectFit="cover"
                          />

                          {isSelected && (
                            <Box
                              position="absolute"
                              top={1}
                              right={1}
                              bg="white"
                              borderRadius="full"
                            >
                              <Icon
                                as={CheckCircleIcon}
                                color="blue.500"
                                boxSize={5}
                              />
                            </Box>
                          )}
                        </Box>
                        <Text
                          fontSize="xs"
                          mt={1}
                          noOfLines={2}
                          textAlign="center"
                          fontWeight={isSelected ? 'bold' : 'normal'}
                        >
                          {toy.name}
                        </Text>
                      </Box>
                    )
                  })}
                </HStack>
              </Box>

              <Box>
                <Text fontWeight="600" mb={3}>
                  2. Overall Engagement
                </Text>
                <HStack spacing={2}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Icon
                      key={star}
                      as={StarIcon}
                      boxSize={8}
                      cursor="pointer"
                      color={star <= rating ? 'yellow.400' : 'gray.200'}
                      fill={star <= rating ? 'currentColor' : 'none'}
                      onClick={() => setRating(star)}
                    />
                  ))}
                </HStack>
              </Box>

              <Box>
                <Text fontWeight="600" mb={3}>
                  3. Regulation & Mood
                </Text>
                <HStack spacing={3}>
                  <Button
                    flex={1}
                    h="auto"
                    py={3}
                    variant={regulation === 'Good' ? 'solid' : 'outline'}
                    colorScheme="green"
                    onClick={() => setRegulation('Good')}
                    display="flex"
                    flexDirection="column"
                    gap={2}
                  >
                    <Icon as={SmileIcon} boxSize={6} />
                    <Text fontSize="sm">Good</Text>
                  </Button>
                  <Button
                    flex={1}
                    h="auto"
                    py={3}
                    variant={regulation === 'Okay' ? 'solid' : 'outline'}
                    colorScheme="yellow"
                    onClick={() => setRegulation('Okay')}
                    display="flex"
                    flexDirection="column"
                    gap={2}
                  >
                    <Icon as={MehIcon} boxSize={6} />
                    <Text fontSize="sm">Okay</Text>
                  </Button>
                  <Button
                    flex={1}
                    h="auto"
                    py={3}
                    variant={regulation === 'Hard' ? 'solid' : 'outline'}
                    colorScheme="red"
                    onClick={() => setRegulation('Hard')}
                    display="flex"
                    flexDirection="column"
                    gap={2}
                  >
                    <Icon as={FrownIcon} boxSize={6} />
                    <Text fontSize="sm">Hard</Text>
                  </Button>
                </HStack>
              </Box>

              {availableAacWords.length > 0 && (
                <Box>
                  <Text fontWeight="600" mb={3}>
                    4. AAC Words Practiced
                  </Text>
                  <SimpleGrid columns={3} spacing={3}>
                    {availableAacWords.map((word) => (
                      <Checkbox
                        key={word}
                        isChecked={selectedAac.includes(word)}
                        onChange={() => toggleAac(word)}
                        colorScheme="blue"
                      >
                        <Text fontSize="sm">{word}</Text>
                      </Checkbox>
                    ))}
                  </SimpleGrid>
                </Box>
              )}

              <Box>
                <Text fontWeight="600" mb={3}>
                  5. Notes (Optional)
                </Text>
                <Textarea
                  placeholder="Any wins, challenges, or things to remember for next time?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  borderRadius="xl"
                  rows={3}
                />
              </Box>

              <Button
                colorScheme="blue"
                size="lg"
                w="full"
                borderRadius="xl"
                onClick={() => void handleSave()}
                isLoading={saving}
              >
                Save Session
              </Button>
            </VStack>
          </CardBody>
        </Card>

        {recentLogs.length > 0 && (
          <Box>
            <Heading size="md" mb={3} color="gray.800">
              Recent sessions
            </Heading>
            <VStack align="stretch" spacing={3}>
              {recentLogs.map((log) => (
                <Card key={log.id} variant="outline" borderRadius="lg">
                  <CardBody py={3}>
                    <HStack mb={2}>
                      <Icon as={CalendarIcon} boxSize={4} color="gray.500" />
                      <Text fontSize="sm" fontWeight="600">
                        {log.date} · {new Date(log.created_at).toLocaleString()}
                      </Text>
                    </HStack>
                    <Text fontSize="sm" color="gray.600">
                      Toys: {log.toyNames?.join(', ') || '—'}
                    </Text>
                    {log.notes && (
                      <Text fontSize="sm" mt={2}>
                        {log.notes}
                      </Text>
                    )}
                  </CardBody>
                </Card>
              ))}
            </VStack>
          </Box>
        )}
      </VStack>
    </Box>
  )
}
