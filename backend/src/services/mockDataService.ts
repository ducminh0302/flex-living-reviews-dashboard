export interface MockHostawayReview {
  id: number;
  type: string;
  status: string;
  rating: number | null;
  publicReview: string;
  reviewCategory: Array<{
    category: string;
    rating: number;
  }>;
  submittedAt: string;
  guestName: string;
  listingName: string;
}

export interface MockHostawayResponse {
  status: string;
  result: MockHostawayReview[];
}

export interface MockProperty {
  id: string;
  name: string;
  address: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export class MockDataService {
  private static generateMockReviews(): MockHostawayReview[] {
    const properties = [
      '2B N1 A - 29 Shoreditch Heights',
      '3B N2 B - 45 Brick Lane',
      '1B Studio - 12 Spitalfields',
      '4B Penthouse - 78 Old Street',
      '2B Garden - 23 Hoxton Square'
    ];

    const reviewTypes = ['guest-to-host', 'host-to-guest'];
    const categories = ['cleanliness', 'communication', 'check_in', 'accuracy', 'location', 'value', 'respect_house_rules'];

    const reviews: MockHostawayReview[] = [];

    for (let i = 1; i <= 50; i++) {
      const propertyIndex = Math.floor(Math.random() * properties.length);
      const reviewType = reviewTypes[Math.floor(Math.random() * reviewTypes.length)];
      const rating = Math.floor(Math.random() * 5) + 1;
      
      const reviewCategories = categories
        .slice(0, Math.floor(Math.random() * 4) + 3) // 3-6 categories
        .map(category => ({
          category,
          rating: Math.floor(Math.random() * 5) + 1
        }));

      const review: MockHostawayReview = {
        id: 7000 + i,
        type: reviewType,
        status: 'published',
        rating: rating,
        publicReview: this.generateMockReviewText(rating),
        reviewCategory: reviewCategories,
        submittedAt: this.generateRandomDate(),
        guestName: this.generateRandomName(),
        listingName: properties[propertyIndex]
      };

      reviews.push(review);
    }

    return reviews;
  }

  private static generateMockReviewText(rating: number): string {
    const positiveReviews = [
      'Excellent stay! The property was exactly as described and very clean.',
      'Great location and comfortable accommodation. Would definitely recommend.',
      'Perfect for our needs. The host was very responsive and helpful.',
      'Beautiful property in a fantastic neighborhood. Had everything we needed.',
      'Wonderful experience. The place was spotless and well-maintained.'
    ];

    const neutralReviews = [
      'Good stay overall. The property was clean and functional.',
      'Decent accommodation for the price. Location was convenient.',
      'Satisfactory experience. Everything was as expected.',
      'The property met our basic needs. Nothing special but adequate.',
      'Fair value for money. Clean and comfortable enough.'
    ];

    const negativeReviews = [
      'Disappointing experience. The property needs better maintenance.',
      'Not as described. Several issues that weren\'t mentioned.',
      'Poor communication from the host. Property was okay but service lacking.',
      'Wouldn\'t recommend. Several problems during our stay.',
      'Below expectations. The property needs attention and updates.'
    ];

    if (rating >= 4) return positiveReviews[Math.floor(Math.random() * positiveReviews.length)];
    if (rating >= 3) return neutralReviews[Math.floor(Math.random() * neutralReviews.length)];
    return negativeReviews[Math.floor(Math.random() * negativeReviews.length)];
  }

  private static generateRandomName(): string {
    const firstNames = ['John', 'Sarah', 'Michael', 'Emma', 'David', 'Lisa', 'James', 'Anna', 'Robert', 'Maria'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    
    return `${firstName} ${lastName}`;
  }

  private static generateRandomDate(): string {
    const start = new Date(2023, 0, 1);
    const end = new Date();
    const randomDate = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    
    return randomDate.toISOString().slice(0, 19).replace('T', ' ');
  }

  public static getMockHostawayReviews(): MockHostawayResponse {
    return {
      status: 'success',
      result: this.generateMockReviews()
    };
  }

  public static getMockProperties(): MockProperty[] {
    return [
      {
        id: 'prop-1',
        name: '2B N1 A - 29 Shoreditch Heights',
        address: '29 Shoreditch Heights, London E1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop-2',
        name: '3B N2 B - 45 Brick Lane',
        address: '45 Brick Lane, London E1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop-3',
        name: '1B Studio - 12 Spitalfields',
        address: '12 Spitalfields, London E1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop-4',
        name: '4B Penthouse - 78 Old Street',
        address: '78 Old Street, London EC1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop-5',
        name: '2B Garden - 23 Hoxton Square',
        address: '23 Hoxton Square, London N1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }
}
