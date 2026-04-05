import React, { useEffect, useState } from 'react'
import {
  Box,
  VStack,
  HStack,
  Image,
  Text,
  Heading,
  Badge,
  Button,
  Flex,
  Icon,
  Divider,
  IconButton,
  useToast,
  SimpleGrid,
  Spinner,
} from '@chakra-ui/react'
import {
  ArrowLeftIcon,
  MapPinIcon,
  CalendarIcon,
  ActivityIcon,
  AlertTriangleIcon,
  MessageCircleIcon,
  PlusIcon,
  CheckCircleIcon,
} from 'lucide-react'
import { useParams, useNavigate } from 'react-router-dom'
import type { Toy } from '@/lib/mockData'
import {
  apiItemDetailToToy,
  type ApiItemDetail,
} from '@/lib/itemAdapter'
import { getChildColor, getDomainColor, getConditionColor } from '../../../utils/colors'

export function ToyDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const [toy, setToy] = useState<Toy | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const r = await fetch(`/api/toys/${encodeURIComponent(id)}`)
        if (!r.ok) {
          if (!cancelled) setToy(null)
          return
        }
        const d = (await r.json()) as ApiItemDetail
        if (cancelled) return
        setToy(apiItemDetailToToy(d))
      } catch {
        if (!cancelled) setToy(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <Flex align="center" justify="center" minH="240px" p={8}>
        <Spinner size="xl" color="purple.500" />
      </Flex>
    )
  }

  if (!toy) {
    return (
      <Flex direction="column" align="center" justify="center" h="100%" p={8}>
        <Heading size="md" mb={4}>
          Toy not found
        </Heading>
        <Text color="gray.600" mb={4} textAlign="center" maxW="md">
          This toy may have been removed, or the list is still loading from the server.
        </Text>
        <Button
          leftIcon={<ArrowLeftIcon size={16} />}
          onClick={() => navigate('/toys')}
        >
          Back to Inventory
        </Button>
      </Flex>
    )
  }

  const imageSrc =
    toy.image_url ||
    toy.image ||
    `https://placehold.co/800x600/8B5CF6/white?text=${encodeURIComponent(toy.name)}`

  const handleAddPlan = () => {
    toast({
      title: 'Added to Plan',
      description: `${toy.name} has been added to today's play plan.`,
      status: 'success',
      duration: 3000,
      isClosable: true,
      position: 'top',
    })
  }

  const handleLogSession = () => {
    navigate('/journal', {
      state: {
        preselectedToy: toy.id,
      },
    })
  }

  return (
    <Box pb={24}>
      <Box
        position="relative"
        h={{
          base: '250px',
          md: '400px',
        }}
        w="100%"
      >
        <Image
          src={imageSrc}
          alt={toy.name}
          objectFit="cover"
          w="100%"
          h="100%"
          fallbackSrc="https://via.placeholder.com/800x600?text=No+Image"
        />

        <IconButton
          aria-label="Go back"
          icon={<Icon as={ArrowLeftIcon} />}
          position="absolute"
          top={4}
          left={4}
          bg="whiteAlpha.900"
          _hover={{
            bg: 'white',
          }}
          borderRadius="full"
          onClick={() => navigate(-1)}
          shadow="md"
        />

        {toy.condition !== 'Good' && (
          <Badge
            position="absolute"
            bottom={4}
            right={4}
            colorScheme={getConditionColor(toy.condition)}
            display="flex"
            alignItems="center"
            gap={1}
            px={3}
            py={1}
            fontSize="sm"
            shadow="md"
          >
            <Icon as={AlertTriangleIcon} boxSize={4} />
            {toy.condition}
          </Badge>
        )}
      </Box>

      <Box
        p={{
          base: 4,
          md: 8,
        }}
        maxW="800px"
        mx="auto"
      >
        <VStack align="stretch" spacing={6}>
          <VStack align="start" spacing={3}>
            <Heading size="xl" color="gray.800">
              {toy.name}
            </Heading>
            <Text fontSize="lg" color="gray.600">
              {toy.description}
            </Text>

            <Flex wrap="wrap" gap={2} mt={2}>
              {toy.tags.map((tag) => (
                <Badge
                  key={tag}
                  colorScheme="gray"
                  variant="solid"
                  bg="gray.200"
                  color="gray.700"
                  px={2}
                  py={1}
                >
                  {tag}
                </Badge>
              ))}
            </Flex>
          </VStack>

          <Divider />

          <SimpleGrid
            columns={{
              base: 1,
              md: 2,
            }}
            spacing={4}
          >
            <InfoRow
              icon={MapPinIcon}
              label="Storage"
              value={toy.storageLocation}
            />

            <Box>
              <Text fontSize="sm" color="gray.500" fontWeight="medium" mb={1}>
                Suitable For
              </Text>
              <Flex gap={2}>
                {toy.suitableFor.map((child) => (
                  <Badge
                    key={child}
                    colorScheme={getChildColor(child)}
                    variant="subtle"
                    px={2}
                    py={1}
                  >
                    {child}
                  </Badge>
                ))}
              </Flex>
            </Box>
            <Box>
              <Text fontSize="sm" color="gray.500" fontWeight="medium" mb={1}>
                Domains
              </Text>
              <Flex wrap="wrap" gap={2}>
                {toy.domains.map((domain) => (
                  <Badge
                    key={domain}
                    colorScheme={getDomainColor(domain)}
                    variant="outline"
                  >
                    {domain}
                  </Badge>
                ))}
              </Flex>
            </Box>
            <InfoRow
              icon={CalendarIcon}
              label="Last Used"
              value={new Date(toy.lastUsed).toLocaleDateString()}
            />

            <InfoRow
              icon={ActivityIcon}
              label="Usage Count"
              value={`${toy.usageCount} sessions`}
            />
          </SimpleGrid>

          {toy.notes && (
            <Box
              bg="yellow.50"
              p={4}
              borderRadius="xl"
              borderLeft="4px"
              borderColor="yellow.400"
            >
              <Text fontSize="sm" fontWeight="bold" color="yellow.800" mb={1}>
                Notes
              </Text>
              <Text fontSize="sm" color="yellow.700">
                {toy.notes}
              </Text>
            </Box>
          )}

          <Divider />

          <Box>
            <HStack mb={3} color="purple.600">
              <Icon as={MessageCircleIcon} />
              <Heading size="md">AAC Core Words</Heading>
            </HStack>
            <Text fontSize="sm" color="gray.600" mb={4}>
              Focus on modeling these words during play:
            </Text>
            <Flex wrap="wrap" gap={3}>
              {toy.aacWords.map((word) => (
                <Button
                  key={word}
                  colorScheme="purple"
                  variant="outline"
                  size="lg"
                  borderRadius="xl"
                  borderWidth="2px"
                  _hover={{
                    bg: 'purple.50',
                  }}
                >
                  {word}
                </Button>
              ))}
            </Flex>
          </Box>

          <Box
            position={{
              base: 'fixed',
              md: 'static',
            }}
            bottom={{
              base: '80px',
              md: 'auto',
            }}
            left={0}
            right={0}
            p={{
              base: 4,
              md: 0,
            }}
            bg={{
              base: 'white',
              md: 'transparent',
            }}
            borderTop={{
              base: '1px solid',
              md: 'none',
            }}
            borderColor="gray.200"
            zIndex={10}
          >
            <VStack spacing={3} maxW="800px" mx="auto">
              <Button
                w="100%"
                size="lg"
                colorScheme="blue"
                leftIcon={<PlusIcon />}
                onClick={handleAddPlan}
                shadow="md"
              >
                Add to Today&apos;s Plan
              </Button>
              <Button
                w="100%"
                size="lg"
                variant="outline"
                colorScheme="gray"
                leftIcon={<CheckCircleIcon />}
                onClick={handleLogSession}
                bg="white"
              >
                Log Session with This Toy
              </Button>
            </VStack>
          </Box>
        </VStack>
      </Box>
    </Box>
  )
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <HStack align="start" spacing={3}>
      <Flex bg="gray.100" p={2} borderRadius="md" color="gray.600" mt={1}>
        <Icon as={icon} boxSize={4} />
      </Flex>
      <Box>
        <Text fontSize="sm" color="gray.500" fontWeight="medium">
          {label}
        </Text>
        <Text fontWeight="medium" color="gray.800">
          {value}
        </Text>
      </Box>
    </HStack>
  )
}
