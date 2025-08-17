import React, { useState, useMemo } from 'react';
import { Star, Filter, SortAsc, SortDesc, Award } from 'lucide-react';
import { PublicReviewCard } from './PublicReviewCard';
import { Review } from '../types/api';

interface PublicReviewsSectionProps {
  reviews: Review[];
  loading?: boolean;
  propertyName?: string;
  averageRating?: number;
  totalReviews?: number;
  showFilters?: boolean;
  featuredReview?: Review;
}

interface PublicFilters {
  rating: number | null;
  sortBy: 'date' | 'rating';
  sortOrder: 'asc' | 'desc';
  category: string;
}

export const PublicReviewsSection: React.FC<PublicReviewsSectionProps> = ({
  reviews,
  loading = false,
  propertyName,
  averageRating,
  totalReviews,
  showFilters = true,
  featuredReview,
}) => {
  const [filters, setFilters] = useState<PublicFilters>({
    rating: null,
    sortBy: 'date',
    sortOrder: 'desc',
    category: '',
  });
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Get unique categories for filter options
  const availableCategories = useMemo(() => {
    const categories = new Set<string>();
    reviews.forEach(review => {
      review.categories?.forEach(cat => categories.add(cat.category));
    });
    return Array.from(categories);
  }, [reviews]);

  // Filter and sort reviews
  const filteredReviews = useMemo(() => {
    let filtered = [...reviews];

    // Filter by rating
    if (filters.rating) {
      filtered = filtered.filter(review => 
        review.rating && Math.floor(review.rating) >= filters.rating!
      );
    }

    // Filter by category
    if (filters.category) {
      filtered = filtered.filter(review =>
        review.categories?.some(cat => cat.category === filters.category)
      );
    }

    // Sort reviews
    filtered.sort((a, b) => {
      if (filters.sortBy === 'date') {
        const dateA = new Date(a.submittedAt).getTime();
        const dateB = new Date(b.submittedAt).getTime();
        return filters.sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      } else {
        const ratingA = a.rating || 0;
        const ratingB = b.rating || 0;
        return filters.sortOrder === 'desc' ? ratingB - ratingA : ratingA - ratingB;
      }
    });

    return filtered;
  }, [reviews, filters]);

  // Show limited reviews initially
  const displayedReviews = showAllReviews ? filteredReviews : filteredReviews.slice(0, 6);

  const renderStars = (rating: number, size: 'sm' | 'md' | 'lg' = 'md') => {
    const sizeClass = {
      sm: 'w-4 h-4',
      md: 'w-5 h-5',
      lg: 'w-6 h-6'
    }[size];

    return (
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={`${sizeClass} ${
              index < Math.floor(rating)
                ? 'text-yellow-400 fill-current'
                : index < rating
                ? 'text-yellow-400 fill-current opacity-50'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const getCategoryDisplayName = (category: string) => {
    const categoryMap: { [key: string]: string } = {
      'cleanliness': 'Cleanliness',
      'communication': 'Communication',
      'check_in': 'Check-in',
      'accuracy': 'Accuracy',
      'location': 'Location',
      'value': 'Value for Money',
      'respect_house_rules': 'House Rules'
    };
    return categoryMap[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="py-12">
        <div className="animate-pulse space-y-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-gray-200 h-48 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Guest Reviews
            {propertyName && (
              <span className="block text-xl font-normal text-gray-600 mt-2">
                for {propertyName}
              </span>
            )}
          </h2>
          
          {averageRating && totalReviews && (
            <div className="flex items-center justify-center space-x-4 mb-8">
              <div className="flex items-center space-x-2">
                {renderStars(averageRating, 'lg')}
                <span className="text-2xl font-bold text-gray-900">
                  {averageRating.toFixed(1)}
                </span>
              </div>
              <div className="text-gray-600">
                Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
              </div>
            </div>
          )}
        </div>

        {/* Featured Review */}
        {featuredReview && (
          <div className="mb-12">
            <div className="flex items-center justify-center mb-6">
              <Award className="w-6 h-6 text-yellow-500 mr-2" />
              <span className="text-lg font-medium text-gray-900">Featured Review</span>
            </div>
            <div className="max-w-4xl mx-auto">
              <PublicReviewCard review={featuredReview} variant="featured" />
            </div>
          </div>
        )}

        {/* Filters */}
        {showFilters && reviews.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <span className="text-sm font-medium text-gray-700">Filter & Sort:</span>
              </div>

              {/* Rating Filter */}
              <select
                value={filters.rating || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  rating: e.target.value ? parseInt(e.target.value) : null 
                }))}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4+ Stars</option>
                <option value="3">3+ Stars</option>
                <option value="2">2+ Stars</option>
                <option value="1">1+ Stars</option>
              </select>

              {/* Category Filter */}
              {availableCategories.length > 0 && (
                <select
                  value={filters.category}
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Categories</option>
                  {availableCategories.map(category => (
                    <option key={category} value={category}>
                      {getCategoryDisplayName(category)}
                    </option>
                  ))}
                </select>
              )}

              {/* Sort Options */}
              <div className="flex items-center space-x-2">
                <select
                  value={filters.sortBy}
                  onChange={(e) => setFilters(prev => ({ 
                    ...prev, 
                    sortBy: e.target.value as 'date' | 'rating' 
                  }))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="date">Sort by Date</option>
                  <option value="rating">Sort by Rating</option>
                </select>

                <button
                  onClick={() => setFilters(prev => ({ 
                    ...prev, 
                    sortOrder: prev.sortOrder === 'desc' ? 'asc' : 'desc' 
                  }))}
                  className="p-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  title={`Sort ${filters.sortOrder === 'desc' ? 'ascending' : 'descending'}`}
                >
                  {filters.sortOrder === 'desc' ? (
                    <SortDesc className="w-4 h-4 text-gray-600" />
                  ) : (
                    <SortAsc className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>

              {/* Clear Filters */}
              {(filters.rating || filters.category) && (
                <button
                  onClick={() => setFilters({
                    rating: null,
                    sortBy: 'date',
                    sortOrder: 'desc',
                    category: '',
                  })}
                  className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>

            {/* Results Count */}
            <div className="mt-4 text-sm text-gray-600">
              Showing {filteredReviews.length} of {reviews.length} reviews
            </div>
          </div>
        )}

        {/* Reviews Grid */}
        {displayedReviews.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {displayedReviews.map((review) => (
                <PublicReviewCard
                  key={review.id}
                  review={review}
                  showPropertyName={!propertyName}
                />
              ))}
            </div>

            {/* Show More Button */}
            {filteredReviews.length > 6 && !showAllReviews && (
              <div className="text-center">
                <button
                  onClick={() => setShowAllReviews(true)}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Show All {filteredReviews.length} Reviews
                </button>
              </div>
            )}

            {/* Show Less Button */}
            {showAllReviews && filteredReviews.length > 6 && (
              <div className="text-center">
                <button
                  onClick={() => setShowAllReviews(false)}
                  className="bg-gray-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors"
                >
                  Show Less
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews found</h3>
            <p className="text-gray-600">
              {filters.rating || filters.category
                ? 'Try adjusting your filters to see more reviews.'
                : 'Be the first to leave a review for this property!'
              }
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
