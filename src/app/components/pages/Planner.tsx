import React, { useEffect, useState } from 'react'
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Button,
  Card,
  CardBody,
  Badge,
  Icon,
  Divider,
  SimpleGrid,
  Spinner,
} from '@chakra-ui/react'
import {
  ClockIcon,
  BatteryIcon,
  TargetIcon,
  SparklesIcon,
  RefreshCwIcon,
} from 'lucide-react'
import type { Toy } from '@/lib/mockData'
import {
  apiItemRowToToy,
  apiItemDetailToToy,
  type ApiItemRow,
  type ApiItemDetail,
} from '@/lib/itemAdapter'
import { ToyCard } from '../ToyCard'

export function Planner() {
  const [step, setStep] = useState(1)
  const [time, setTime] = useState('')
  const [energy, setEnergy] = useState('')
  const [goal, setGoal] = useState('')
  const [recommendations, setRecommendations] = useState<{
    answer: string
    toyIds: string[]
  } | null>(null)
  const [recommendationToys, setRecommendationToys] = useState<Toy[]>([])
  const [rotationToys, setRotationToys] = useState<Toy[]>([])
  const [loadingAi, setLoadingAi] = useState(false)

  useEffect(() => {
    let cancelled = false
    void fetch('/api/toys?limit=4&sort=last_used_asc')
      .then((r) => r.json())
      .then((rows) => {
        if (cancelled) return
        setRotationToys(
          Array.isArray(rows)
            ? (rows as ApiItemRow[]).map(apiItemRowToToy)
            : []
        )
      })
      .catch(() => {
        if (!cancelled) setRotationToys([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSuggest = async () => {
    setLoadingAi(true)
    setStep(4)
    setRecommendations(null)
    setRecommendationToys([])
    try {
      const res = await fetch('/api/search/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `We have ${time} minutes available. Energy level is ${energy}. The goal is to ${goal}. Suggest 1-3 activities from our toy inventory.`,
        }),
      })
      const data = (await res.json()) as {
        answer?: string
        toyIds?: string[]
      }
      setRecommendations({
        answer: data.answer ?? 'Search unavailable',
        toyIds: data.toyIds ?? [],
      })
      const toys: Toy[] = []
      for (const id of (data.toyIds ?? []).slice(0, 3)) {
        const tr = await fetch(`/api/toys/${encodeURIComponent(id)}`)
        if (tr.ok) {
          const d = (await tr.json()) as ApiItemDetail
          toys.push(apiItemDetailToToy(d))
        }
      }
      setRecommendationToys(toys)
    } catch {
      setRecommendations({ answer: 'Search unavailable', toyIds: [] })
    } finally {
      setLoadingAi(false)
    }
  }

  const resetPlanner = () => {
    setStep(1)
    setTime('')
    setEnergy('')
    setGoal('')
    setRecommendations(null)
    setRecommendationToys([])
  }

  return (
    <Box p={4} maxW="container.xl" mx="auto">
      <VStack spacing={8} align="stretch">
        <Box>
          <Heading size="lg" mb={2} color="gray.800">
            Play Planner
          </Heading>
          <Text color="gray.600">
            Find the perfect activity or manage toy rotation.
          </Text>
        </Box>

        <Card variant="outline" bg="white" borderRadius="xl" shadow="sm">
          <CardBody>
            <HStack mb={4}>
              <Icon as={SparklesIcon} color="purple.500" boxSize={5} />
              <Heading size="md" color="gray.800">
                Play Now Recommender
              </Heading>
            </HStack>

            {step < 4 ? (
              <VStack align="stretch" spacing={6}>
                <Box opacity={step >= 1 ? 1 : 0.4}>
                  <HStack mb={3}>
                    <Badge colorScheme="blue" borderRadius="full" px={2}>
                      1
                    </Badge>
                    <Icon as={ClockIcon} color="gray.500" boxSize={4} />
                    <Text fontWeight="600">Time Available</Text>
                  </HStack>
                  <HStack spacing={3} overflowX="auto" pb={2}>
                    {['15 min', '30 min', '1 hour+'].map((t) => (
                      <Button
                        key={t}
                        variant={time === t ? 'solid' : 'outline'}
                        colorScheme={time === t ? 'blue' : 'gray'}
                        onClick={() => {
                          setTime(t)
                          setStep(Math.max(step, 2))
                        }}
                        borderRadius="full"
                        size="sm"
                      >
                        {t}
                      </Button>
                    ))}
                  </HStack>
                </Box>

                <Box
                  opacity={step >= 2 ? 1 : 0.4}
                  pointerEvents={step >= 2 ? 'auto' : 'none'}
                >
                  <HStack mb={3}>
                    <Badge colorScheme="blue" borderRadius="full" px={2}>
                      2
                    </Badge>
                    <Icon as={BatteryIcon} color="gray.500" boxSize={4} />
                    <Text fontWeight="600">Energy Level</Text>
                  </HStack>
                  <HStack spacing={3} overflowX="auto" pb={2}>
                    {['Low', 'Medium', 'High'].map((e) => (
                      <Button
                        key={e}
                        variant={energy === e ? 'solid' : 'outline'}
                        colorScheme={energy === e ? 'blue' : 'gray'}
                        onClick={() => {
                          setEnergy(e)
                          setStep(Math.max(step, 3))
                        }}
                        borderRadius="full"
                        size="sm"
                      >
                        {e}
                      </Button>
                    ))}
                  </HStack>
                </Box>

                <Box
                  opacity={step >= 3 ? 1 : 0.4}
                  pointerEvents={step >= 3 ? 'auto' : 'none'}
                >
                  <HStack mb={3}>
                    <Badge colorScheme="blue" borderRadius="full" px={2}>
                      3
                    </Badge>
                    <Icon as={TargetIcon} color="gray.500" boxSize={4} />
                    <Text fontWeight="600">Goal</Text>
                  </HStack>
                  <HStack spacing={3} overflowX="auto" pb={2}>
                    {['Calming', 'Active', 'Learning', 'Joint Play'].map(
                      (g) => (
                        <Button
                          key={g}
                          variant={goal === g ? 'solid' : 'outline'}
                          colorScheme={goal === g ? 'blue' : 'gray'}
                          onClick={() => setGoal(g)}
                          borderRadius="full"
                          size="sm"
                        >
                          {g}
                        </Button>
                      )
                    )}
                  </HStack>
                </Box>

                <Button
                  colorScheme="blue"
                  size="lg"
                  w="full"
                  mt={2}
                  isDisabled={!time || !energy || !goal}
                  isLoading={loadingAi}
                  onClick={() => void handleSuggest()}
                  borderRadius="xl"
                >
                  Get Suggestion
                </Button>
              </VStack>
            ) : (
              <VStack align="stretch" spacing={4}>
                {loadingAi ? (
                  <HStack py={8} justify="center">
                    <Spinner />
                    <Text>Getting suggestions…</Text>
                  </HStack>
                ) : (
                  <>
                    {recommendations && (
                      <Card
                        bg="purple.50"
                        borderColor="purple.100"
                        borderWidth="1px"
                        shadow="sm"
                      >
                        <CardBody>
                          <HStack mb={2} color="purple.700">
                            <Icon as={SparklesIcon} />
                            <Heading size="sm">Suggestion</Heading>
                          </HStack>
                          <Text fontSize="sm" color="gray.800" whiteSpace="pre-wrap">
                            {recommendations.answer}
                          </Text>
                        </CardBody>
                      </Card>
                    )}
                    <SimpleGrid
                      columns={{ base: 1, md: 3 }}
                      spacing={4}
                    >
                      {recommendationToys.map((toy) => (
                        <ToyCard key={toy.id} toy={toy} />
                      ))}
                    </SimpleGrid>
                    <Button
                      variant="outline"
                      onClick={resetPlanner}
                      borderRadius="xl"
                    >
                      Start Over
                    </Button>
                  </>
                )}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Divider />

        <Box>
          <HStack mb={4} justify="space-between">
            <HStack>
              <Icon as={RefreshCwIcon} color="blue.500" boxSize={5} />
              <Heading size="md" color="gray.800">
                Rotation Manager
              </Heading>
            </HStack>
            <Badge colorScheme="orange">Needs Attention</Badge>
          </HStack>
          <Text color="gray.600" fontSize="sm" mb={4}>
            These toys haven&apos;t been used recently. Consider bringing them
            out to refresh play options.
          </Text>

          <SimpleGrid
            columns={{
              base: 1,
              md: 2,
              lg: 4,
            }}
            spacing={4}
          >
            {rotationToys.map((toy) => (
              <ToyCard key={toy.id} toy={toy} />
            ))}
          </SimpleGrid>
        </Box>
      </VStack>
    </Box>
  )
}
