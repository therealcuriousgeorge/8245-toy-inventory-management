import React from 'react'
import {
  Box,
  Image,
  Text,
  Flex,
  Badge,
  VStack,
  HStack,
  Icon,
  Button,
  Card,
  CardBody,
} from '@chakra-ui/react'
import {
  MapPinIcon,
  CalendarIcon,
  PlusIcon,
  AlertTriangleIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Toy } from '@/lib/mockData'
import { getChildColor, getDomainColor, getConditionColor } from '../../utils/colors'

interface ToyCardProps {
  toy: Toy
}

export function ToyCard({ toy }: ToyCardProps) {
  const navigate = useNavigate()

  const handleCardClick = () => {
    navigate(`/toys/${toy.id}`)
  }

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    alert(`Added ${toy.name} to today's plan!`)
  }

  const imageSrc =
    toy.image_url ||
    toy.image ||
    `https://placehold.co/300x300/8B5CF6/white?text=${encodeURIComponent(toy.name)}`

  const timeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 30) return `${diffDays}d ago`
    return '> 1mo ago'
  }

  return (
    <Card
      cursor="pointer"
      onClick={handleCardClick}
      _hover={{
        transform: 'translateY(-2px)',
        shadow: 'md',
      }}
      transition="all 0.2s"
      overflow="hidden"
      bg="white"
    >
      <Box position="relative" h="160px" w="100%">
        <Image
          src={imageSrc}
          alt={toy.name}
          objectFit="cover"
          w="100%"
          h="100%"
          fallbackSrc="https://via.placeholder.com/400x300?text=No+Image"
        />

        <Flex position="absolute" top={2} right={2} gap={1}>
          {toy.suitableFor.map((child) => (
            <Box
              key={child}
              w={3}
              h={3}
              borderRadius="full"
              bg={`${getChildColor(child)}.500`}
              boxShadow="0 0 0 2px white"
              title={`Suitable for ${child}`}
            />
          ))}
        </Flex>
        {toy.condition !== 'Good' && (
          <Badge
            position="absolute"
            top={2}
            left={2}
            colorScheme={getConditionColor(toy.condition)}
            display="flex"
            alignItems="center"
            gap={1}
          >
            <Icon as={AlertTriangleIcon} boxSize={3} />
            {toy.condition}
          </Badge>
        )}
      </Box>

      <CardBody p={4}>
        <VStack align="start" spacing={3}>
          <Box w="100%">
            <Text fontWeight="bold" fontSize="lg" noOfLines={1} color="gray.800">
              {toy.name}
            </Text>
            <Flex flexWrap="wrap" gap={1} mt={1}>
              {toy.domains.slice(0, 2).map((domain) => (
                <Badge
                  key={domain}
                  colorScheme={getDomainColor(domain)}
                  variant="subtle"
                  fontSize="xs"
                >
                  {domain}
                </Badge>
              ))}
              {toy.domains.length > 2 && (
                <Badge colorScheme="gray" variant="subtle" fontSize="xs">
                  +{toy.domains.length - 2}
                </Badge>
              )}
            </Flex>
          </Box>

          <VStack align="start" spacing={1} w="100%" color="gray.500" fontSize="sm">
            <HStack>
              <Icon as={MapPinIcon} boxSize={4} />
              <Text noOfLines={1}>{toy.storageLocation}</Text>
            </HStack>
            <HStack>
              <Icon as={CalendarIcon} boxSize={4} />
              <Text>Used {timeAgo(toy.lastUsed)}</Text>
            </HStack>
          </VStack>

          <Button
            w="100%"
            size="sm"
            colorScheme="blue"
            variant="outline"
            leftIcon={<PlusIcon size={16} />}
            onClick={handleAddClick}
            mt={1}
          >
            Add to Plan
          </Button>
        </VStack>
      </CardBody>
    </Card>
  )
}
