import type { User, Review, Business } from "./types"

// Placeholder users
export const placeholderUsers: User[] = [
  {
    user_id: "user_001",
    name: "John Smith",
    review_count: 42,
    yelping_since: "2018-03-15",
    friends: ["user_002", "user_003", "user_004"],
  },
  {
    user_id: "user_002",
    name: "Sarah Johnson",
    review_count: 128,
    yelping_since: "2016-07-22",
    friends: ["user_001", "user_003"],
  },
  {
    user_id: "user_003",
    name: "Michael Chen",
    review_count: 67,
    yelping_since: "2019-11-08",
    friends: ["user_001", "user_002", "user_004"],
  },
  {
    user_id: "user_004",
    name: "Emily Davis",
    review_count: 89,
    yelping_since: "2017-05-30",
    friends: ["user_001", "user_003"],
  },
]

// Placeholder reviews
export const placeholderReviews: Review[] = [
  {
    review_id: "review_001",
    user_id: "user_001",
    business_id: "biz_001",
    stars: 5,
    useful: 12,
    funny: 3,
    cool: 8,
    text: "Absolutely amazing experience! The food was incredible, service was top-notch, and the ambiance was perfect. Will definitely be coming back.",
    date: "2024-01-15",
  },
  {
    review_id: "review_002",
    user_id: "user_001",
    business_id: "biz_002",
    stars: 4,
    useful: 8,
    funny: 5,
    cool: 4,
    text: "Great coffee and pastries. The staff was friendly and the atmosphere was cozy. Only minor complaint is it can get crowded during peak hours.",
    date: "2024-02-20",
  },
  {
    review_id: "review_003",
    user_id: "user_002",
    business_id: "biz_001",
    stars: 4,
    useful: 15,
    funny: 2,
    cool: 10,
    text: "Really enjoyed my dinner here. The pasta was cooked perfectly and the wine selection was impressive. A bit pricey but worth it for special occasions.",
    date: "2024-01-28",
  },
  {
    review_id: "review_004",
    user_id: "user_001",
    business_id: "biz_003",
    stars: 3,
    useful: 6,
    funny: 1,
    cool: 2,
    text: "Decent gym with good equipment. Could use better ventilation and more staff during busy hours. Membership prices are reasonable.",
    date: "2024-03-05",
  },
  {
    review_id: "review_005",
    user_id: "user_003",
    business_id: "biz_002",
    stars: 5,
    useful: 20,
    funny: 8,
    cool: 12,
    text: "Best coffee shop in town! The baristas really know their craft. Love the local artwork on the walls and the community vibe.",
    date: "2024-02-14",
  },
]

// Placeholder businesses
export const placeholderBusinesses: Business[] = [
  {
    business_id: "biz_001",
    name: "Bella Italia Restaurant",
    address: "123 Main Street",
    city: "San Francisco",
    state: "CA",
    postal_code: "94102",
    latitude: 37.7749,
    longitude: -122.4194,
    stars: 4.5,
    review_count: 256,
    is_open: true,
    attributes: {
      RestaurantsPriceRange2: "3",
      BikeParking: true,
      HasTV: false,
      OutdoorSeating: true,
      RestaurantsReservations: true,
      WiFi: "free",
    },
    categories: ["Italian", "Restaurant", "Fine Dining"],
    hours: {
      Monday: "11:00-22:00",
      Tuesday: "11:00-22:00",
      Wednesday: "11:00-22:00",
      Thursday: "11:00-22:00",
      Friday: "11:00-23:00",
      Saturday: "10:00-23:00",
      Sunday: "10:00-21:00",
    },
  },
  {
    business_id: "biz_002",
    name: "Morning Brew Coffee",
    address: "456 Oak Avenue",
    city: "San Francisco",
    state: "CA",
    postal_code: "94103",
    latitude: 37.7751,
    longitude: -122.4180,
    stars: 4.8,
    review_count: 189,
    is_open: true,
    attributes: {
      RestaurantsPriceRange2: "1",
      BikeParking: true,
      HasTV: false,
      OutdoorSeating: true,
      WiFi: "free",
    },
    categories: ["Coffee", "Cafe", "Breakfast"],
    hours: {
      Monday: "6:00-18:00",
      Tuesday: "6:00-18:00",
      Wednesday: "6:00-18:00",
      Thursday: "6:00-18:00",
      Friday: "6:00-19:00",
      Saturday: "7:00-19:00",
      Sunday: "7:00-17:00",
    },
  },
  {
    business_id: "biz_003",
    name: "FitLife Gym",
    address: "789 Fitness Blvd",
    city: "San Francisco",
    state: "CA",
    postal_code: "94104",
    latitude: 37.7755,
    longitude: -122.4170,
    stars: 3.9,
    review_count: 134,
    is_open: true,
    attributes: {
      BusinessParking: "lot",
      WiFi: "free",
      BusinessAcceptsCreditCards: true,
    },
    categories: ["Gym", "Fitness", "Health"],
    hours: {
      Monday: "5:00-23:00",
      Tuesday: "5:00-23:00",
      Wednesday: "5:00-23:00",
      Thursday: "5:00-23:00",
      Friday: "5:00-22:00",
      Saturday: "6:00-20:00",
      Sunday: "6:00-20:00",
    },
  },
  {
    business_id: "biz_004",
    name: "Sakura Sushi",
    address: "321 Cherry Lane",
    city: "San Francisco",
    state: "CA",
    postal_code: "94105",
    latitude: 37.7760,
    longitude: -122.4160,
    stars: 4.6,
    review_count: 312,
    is_open: true,
    attributes: {
      RestaurantsPriceRange2: "2",
      BikeParking: true,
      HasTV: true,
      OutdoorSeating: false,
      RestaurantsReservations: true,
      WiFi: "no",
    },
    categories: ["Japanese", "Sushi", "Asian"],
    hours: {
      Monday: "12:00-22:00",
      Tuesday: "12:00-22:00",
      Wednesday: "12:00-22:00",
      Thursday: "12:00-22:00",
      Friday: "12:00-23:00",
      Saturday: "11:00-23:00",
      Sunday: "11:00-21:00",
    },
  },
  {
    business_id: "biz_005",
    name: "The Book Nook",
    address: "555 Library Way",
    city: "San Francisco",
    state: "CA",
    postal_code: "94106",
    latitude: 37.7765,
    longitude: -122.4150,
    stars: 4.7,
    review_count: 98,
    is_open: false,
    attributes: {
      WiFi: "free",
      BusinessAcceptsCreditCards: true,
      WheelchairAccessible: true,
    },
    categories: ["Bookstore", "Shopping", "Entertainment"],
    hours: {
      Monday: "9:00-20:00",
      Tuesday: "9:00-20:00",
      Wednesday: "9:00-20:00",
      Thursday: "9:00-20:00",
      Friday: "9:00-21:00",
      Saturday: "10:00-21:00",
      Sunday: "10:00-18:00",
    },
  },
]

// Helper functions to get data
export function getUserById(user_id: string): User | undefined {
  return placeholderUsers.find((user) => user.user_id === user_id)
}

export function getBusinessById(business_id: string): Business | undefined {
  return placeholderBusinesses.find((biz) => biz.business_id === business_id)
}

export function getReviewsByUserId(user_id: string): Review[] {
  return placeholderReviews.filter((review) => review.user_id === user_id)
}

export function getReviewsByBusinessId(business_id: string): Review[] {
  return placeholderReviews.filter((review) => review.business_id === business_id)
}

export function getUserFriends(user_id: string): User[] {
  const user = getUserById(user_id)
  if (!user) return []
  return user.friends
    .map((friendId) => getUserById(friendId))
    .filter((friend): friend is User => friend !== undefined)
}

export function calculateReviewStats(reviews: Review[]) {
  if (reviews.length === 0) {
    return {
      average_useful: 0,
      average_funny: 0,
      average_cool: 0,
      average_stars: 0,
      total_reviews: 0,
    }
  }

  const totals = reviews.reduce(
    (acc, review) => ({
      useful: acc.useful + review.useful,
      funny: acc.funny + review.funny,
      cool: acc.cool + review.cool,
      stars: acc.stars + review.stars,
    }),
    { useful: 0, funny: 0, cool: 0, stars: 0 }
  )

  return {
    average_useful: totals.useful / reviews.length,
    average_funny: totals.funny / reviews.length,
    average_cool: totals.cool / reviews.length,
    average_stars: totals.stars / reviews.length,
    total_reviews: reviews.length,
  }
}

// Placeholder recommended businesses (simulating recommendation system output)
export function getRecommendedBusinesses(user_id: string): Business[] {
  // In a real implementation, this would call your recommendation backend
  // For now, return all businesses as "recommended"
  return placeholderBusinesses.filter((biz) => biz.is_open)
}
