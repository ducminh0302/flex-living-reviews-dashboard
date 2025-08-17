import React from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Star, Users, Calendar, ArrowLeft } from 'lucide-react';
import { PublicReviewsSection } from '../components/PublicReviewsSection';
import { usePublicReviews, useProperty } from '../hooks/useApi';

export const PublicPropertyReviews: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: property, isLoading: propertyLoading } = useProperty(id || '');
  const { 
    data: reviewsData, 
    isLoading: reviewsLoading 
  } = usePublicReviews(id || '', { limit: 50 });

  const reviews = reviewsData?.reviews || [];
  const statistics = reviewsData?.statistics;

  // Find featured review (highest rated recent review)
  const featuredReview = React.useMemo(() => {
    const recentReviews = reviews
      .filter(review => review.rating && review.rating >= 4.5)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    return recentReviews[0];
  }, [reviews]);

  if (propertyLoading || reviewsLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="animate-pulse space-y-8">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="h-48 bg-gray-200 rounded-lg"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-48 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Property Not Found</h1>
          <p className="text-gray-600 mb-8">
            The property you're looking for doesn't exist or is no longer available.
          </p>
          <a
            href="/"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Return to Homepage
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <a
              href="/"
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Properties</span>
            </a>
            <div className="ml-auto">
              <span className="text-lg font-semibold text-gray-900">Flex Living</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Property Hero Section */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              {property.name}
            </h1>
            {property.address && (
              <div className="flex items-center justify-center text-gray-600 mb-6">
                <MapPin className="w-5 h-5 mr-2" />
                <span className="text-lg">{property.address}</span>
              </div>
            )}
          </div>

          {/* Property Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-blue-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-6 h-6 text-blue-700" />
              </div>
              <div className="text-3xl font-bold text-blue-900 mb-1">
                {property.reviewStats.averageRating.toFixed(1)}
              </div>
              <div className="text-sm text-blue-700">Average Rating</div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-green-700" />
              </div>
              <div className="text-3xl font-bold text-green-900 mb-1">
                {property.reviewStats.selectedReviews}
              </div>
              <div className="text-sm text-green-700">Guest Reviews</div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-purple-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-6 h-6 text-purple-700" />
              </div>
              <div className="text-3xl font-bold text-purple-900 mb-1">
                {property.reviewStats.totalReviews > 0 
                  ? Math.round((property.reviewStats.selectedReviews / property.reviewStats.totalReviews) * 100)
                  : 0
                }%
              </div>
              <div className="text-sm text-purple-700">Recommendation Rate</div>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-yellow-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="text-yellow-700 font-bold text-lg">#{property.reviewStats.categoryAverages.length}</div>
              </div>
              <div className="text-3xl font-bold text-yellow-900 mb-1">
                {property.reviewStats.categoryAverages.length}
              </div>
              <div className="text-sm text-yellow-700">Rating Categories</div>
            </div>
          </div>

          {/* Category Ratings Overview */}
          {property.reviewStats.categoryAverages.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-12">
              <h3 className="text-xl font-semibold text-gray-900 mb-6 text-center">
                What Guests Love Most
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {property.reviewStats.categoryAverages
                  .sort((a, b) => b.average - a.average)
                  .map((cat) => {
                    const getCategoryIcon = (category: string) => {
                      const icons: { [key: string]: React.ReactNode } = {
                        'cleanliness': '🧹',
                        'communication': '💬',
                        'check_in': '🔑',
                        'accuracy': '✅',
                        'location': '📍',
                        'value': '💰',
                        'respect_house_rules': '📋'
                      };
                      return icons[category] || '⭐';
                    };

                    const getCategoryDisplayName = (category: string) => {
                      const categoryMap: { [key: string]: string } = {
                        'cleanliness': 'Cleanliness',
                        'communication': 'Communication',
                        'check_in': 'Check-in Experience',
                        'accuracy': 'Accuracy',
                        'location': 'Location',
                        'value': 'Value for Money',
                        'respect_house_rules': 'House Rules'
                      };
                      return categoryMap[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                    };

                    return (
                      <div key={cat.category} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl">
                          {getCategoryIcon(cat.category)}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900">
                            {getCategoryDisplayName(cat.category)}
                          </div>
                          <div className="flex items-center space-x-2 mt-1">
                            <div className="flex">
                              {Array.from({ length: 5 }, (_, index) => (
                                <Star
                                  key={index}
                                  className={`w-4 h-4 ${
                                    index < Math.floor(cat.average)
                                      ? 'text-yellow-400 fill-current'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm font-semibold text-gray-700">
                              {cat.average.toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Reviews Section */}
      <PublicReviewsSection
        reviews={reviews}
        loading={reviewsLoading}
        propertyName={property.name}
        averageRating={statistics?.averageRating}
        totalReviews={statistics?.totalReviews}
        featuredReview={featuredReview}
      />

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-6">
            <h3 className="text-2xl font-bold mb-2">Flex Living</h3>
            <p className="text-gray-400">Premium serviced accommodations in London</p>
          </div>
          <div className="border-t border-gray-800 pt-6">
            <p className="text-gray-400 text-sm">
              © 2024 Flex Living. All rights reserved. | 
              <a href="#" className="hover:text-white ml-1">Privacy Policy</a> | 
              <a href="#" className="hover:text-white ml-1">Terms of Service</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
