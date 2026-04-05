import React, { useEffect, useState } from 'react'
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Card,
  CardBody,
  SimpleGrid,
  Icon,
} from '@chakra-ui/react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { ActivityIcon, CalendarIcon } from 'lucide-react'
import { getDomainColor } from '../../../utils/colors'

const CHAKRA_HEX: Record<string, string> = {
  orange: '#ed8936',
  teal: '#319795',
  cyan: '#00b5d8',
  pink: '#ed64a6',
  yellow: '#ecc94b',
  purple: '#9f7aea',
  gray: '#a0aec0',
}

function domainHex(name: string): string {
  const c = getDomainColor(name)
  return CHAKRA_HEX[c] ?? '#a0aec0'
}

type InsightsPayload = {
  totalPlayMinutesThisWeek: number
  aacWordsThisWeek: string[]
  topToys: { title: string; image_url: string | null; use_count: number }[]
  neverUsedToys: { title: string; image_url: string | null }[]
  domainBreakdown: { name: string; count: number }[]
}

type SessionRow = {
  id: number
  date: string
  toyNames: string[]
  notes?: string | null
  created_at?: string
}

export function Insights() {
  const [insights, setInsights] = useState<InsightsPayload | null>(null)
  const [sessions, setSessions] = useState<SessionRow[]>([])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      fetch('/api/insights').then((r) => r.json()),
      fetch('/api/sessions').then((r) => r.json()),
    ])
      .then(([ins, sess]) => {
        if (cancelled) return
        setInsights(ins as InsightsPayload)
        setSessions(Array.isArray(sess) ? (sess as SessionRow[]) : [])
      })
      .catch(() => {
        if (!cancelled) {
          setInsights(null)
          setSessions([])
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const domainData =
    insights?.domainBreakdown.map((d) => ({
      name: d.name,
      value: d.count,
      color: domainHex(d.name),
    })) ?? []

  const topToysData =
    insights?.topToys.map((t) => ({
      name:
        t.title.length > 15 ? t.title.substring(0, 15) + '...' : t.title,
      usage: t.use_count,
    })) ?? []

  return (
    <Box p={4} maxW="container.xl" mx="auto" pb={24}>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="lg" mb={2} color="gray.800">
            Insights
          </Heading>
          <Text color="gray.600">
            Track play patterns and domain balance over time.
          </Text>
        </Box>

        {insights && (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <Card bg="white" shadow="sm" borderRadius="xl">
              <CardBody>
                <Text fontSize="sm" color="gray.500">
                  Minutes played this week
                </Text>
                <Text fontSize="3xl" fontWeight="bold" color="gray.800">
                  {insights.totalPlayMinutesThisWeek}
                </Text>
              </CardBody>
            </Card>
            <Card bg="white" shadow="sm" borderRadius="xl">
              <CardBody>
                <Text fontSize="sm" color="gray.500">
                  AAC words this week
                </Text>
                <Text fontSize="3xl" fontWeight="bold" color="gray.800">
                  {insights.aacWordsThisWeek.length}
                </Text>
              </CardBody>
            </Card>
          </SimpleGrid>
        )}

        <SimpleGrid
          columns={{
            base: 1,
            lg: 2,
          }}
          spacing={6}
        >
          <Card variant="outline" bg="white" borderRadius="xl" shadow="sm">
            <CardBody>
              <Heading size="md" mb={4} color="gray.800">
                Domain Balance
              </Heading>
              {domainData.length === 0 ? (
                <Text color="gray.500" fontSize="sm">
                  No domain data yet.
                </Text>
              ) : (
                <>
                  <Box h="250px" w="full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={domainData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {domainData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                  <HStack wrap="wrap" justify="center" spacing={4} mt={2}>
                    {domainData.map((domain) => (
                      <HStack key={domain.name} spacing={1}>
                        <Box
                          w={3}
                          h={3}
                          borderRadius="full"
                          bg={domain.color}
                        />
                        <Text fontSize="xs" color="gray.600">
                          {domain.name}
                        </Text>
                      </HStack>
                    ))}
                  </HStack>
                </>
              )}
            </CardBody>
          </Card>

          <Card variant="outline" bg="white" borderRadius="xl" shadow="sm">
            <CardBody>
              <Heading size="md" mb={4} color="gray.800">
                Most Used Toys
              </Heading>
              {topToysData.length === 0 ? (
                <Text color="gray.500" fontSize="sm">
                  No session data yet.
                </Text>
              ) : (
                <Box h="250px" w="full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topToysData}
                      layout="vertical"
                      margin={{
                        top: 5,
                        right: 30,
                        left: 20,
                        bottom: 5,
                      }}
                    >
                      <XAxis type="number" hide />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={100}
                        tick={{
                          fontSize: 12,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        cursor={{
                          fill: 'transparent',
                        }}
                      />

                      <Bar
                        dataKey="usage"
                        fill="#3182ce"
                        radius={[0, 4, 4, 0]}
                        barSize={20}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardBody>
          </Card>

          <Card
            variant="outline"
            bg="white"
            borderRadius="xl"
            shadow="sm"
            gridColumn={{
              lg: 'span 2',
            }}
          >
            <CardBody>
              <HStack mb={4}>
                <Icon as={ActivityIcon} color="blue.500" />
                <Heading size="md" color="gray.800">
                  Recent Sessions
                </Heading>
              </HStack>

              {sessions.length === 0 ? (
                <Text color="gray.500" fontSize="sm">
                  No sessions logged yet.
                </Text>
              ) : (
                <VStack align="stretch" spacing={4}>
                  {sessions.slice(0, 5).map((session) => (
                    <Box
                      key={session.id}
                      p={4}
                      bg="gray.50"
                      borderRadius="lg"
                      border="1px"
                      borderColor="gray.100"
                    >
                      <HStack mb={2}>
                        <Icon
                          as={CalendarIcon}
                          boxSize={4}
                          color="gray.500"
                        />
                        <Text fontSize="sm" fontWeight="600" color="gray.700">
                          {session.date}
                          {session.created_at
                            ? ` · ${new Date(session.created_at).toLocaleString()}`
                            : ''}
                        </Text>
                      </HStack>
                      <Text fontSize="sm" color="gray.600">
                        Played with:{' '}
                        <Text as="span" fontWeight="500" color="gray.800">
                          {(session.toyNames ?? []).join(', ') || '—'}
                        </Text>
                      </Text>
                    </Box>
                  ))}
                </VStack>
              )}
            </CardBody>
          </Card>
        </SimpleGrid>
      </VStack>
    </Box>
  )
}
