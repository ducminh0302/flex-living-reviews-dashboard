import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, MapPin, Users, ArrowRight, Award, Sparkles } from 'lucide-react';
import { useProperties } from '../hooks/useApi';
import { Property } from '../types/api';

interface PublicPropertyCardProps {
  property: Property;
  onClick: () => void;
}

const PublicPropertyCard: React.FC<PublicPropertyCardProps> = ({ property, onClick }) => {
  const { reviewStats } = property;

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={`w-4 h-4 ${
              index < Math.floor(rating)
                ? 'text-yellow-400 fill-current'
                : index < rating
                ? 'text-yellow-400 fill-current opacity-50'
                : 'text-gray-300'
            }`}
          />
        ))}
        <span className="ml-2 text-sm font-medium text-gray-700">
          {rating.toFixed(1)}
        </span>
      </div>
    );
  };

  const getPerformanceBadge = () => {
    const rating = reviewStats.averageRating;
    const publicationRate = reviewStats.totalReviews > 0 
      ? (reviewStats.selectedReviews / reviewStats.totalReviews) * 100 
      : 0;

    if (rating >= 4.5 && publicationRate >= 80) {
      return (
        <div className="absolute top-4 left-4 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center">
          <Award className="w-3 h-3 mr-1" />
          Top Rated
        </div>
      );
    } else if (rating >= 4.0 && publicationRate >= 70) {
      return (
        <div className="absolute top-4 left-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center">
          <Sparkles className="w-3 h-3 mr-1" />
          Excellent
        </div>
      );
    }
    return null;
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group relative"
    >
      {getPerformanceBadge()}
      
      {/* Property Image Placeholder */}
      <div className="h-48 bg-gradient-to-br from-blue-100 to-indigo-200 relative overflow-hidden">
        <div className="absolute inset-0 bg-black bg-opacity-20 group-hover:bg-opacity-10 transition-all duration-300" />
        <div className="absolute bottom-4 left-4 text-white">
          <div className="text-lg font-semibold">{property.name}</div>
          {property.address && (
            <div className="flex items-center text-sm opacity-90">
              <MapPin className="w-3 h-3 mr-1" />
              {property.address}
            </div>
          )}
        </div>
      </div>

      <div className="p-6">
        {/* Rating */}
        <div className="flex items-center justify-between mb-4">
          {renderStars(reviewStats.averageRating)}
          <span className="text-sm text-gray-500">
            {reviewStats.selectedReviews} reviews
          </span>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {reviewStats.averageRating.toFixed(1)}
            </div>
            <div className="text-xs text-gray-500">Rating</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {reviewStats.selectedReviews}
            </div>
            <div className="text-xs text-gray-500">Reviews</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {reviewStats.totalReviews > 0 
                ? Math.round((reviewStats.selectedReviews / reviewStats.totalReviews) * 100)
                : 0
              }%
            </div>
            <div className="text-xs text-gray-500">Recommend</div>
          </div>
        </div>

        {/* Top Categories */}
        {reviewStats.categoryAverages.length > 0 && (
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">Guests love:</div>
            <div className="flex flex-wrap gap-1">
              {reviewStats.categoryAverages
                .sort((a, b) => b.average - a.average)
                .slice(0, 3)
                .map((cat) => {
                  const getCategoryDisplayName = (category: string) => {
                    const categoryMap: { [key: string]: string } = {
                      'cleanliness': 'Cleanliness',
                      'communication': 'Communication',
                      'check_in': 'Check-in',
                      'accuracy': 'Accuracy',
                      'location': 'Location',
                      'value': 'Value',
                      'respect_house_rules': 'House Rules'
                    };
                    return categoryMap[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                  };

                  return (
                    <span
                      key={cat.category}
                      className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
                    >
                      {getCategoryDisplayName(cat.category)} {cat.average.toFixed(1)}
                    </span>
                  );
                })}
            </div>
          </div>
        )}

        {/* Action */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">View all reviews</span>
          <ArrowRight className="w-4 h-4 text-blue-600 group-hover:translate-x-1 transition-transform duration-200" />
        </div>
      </div>
    </div>
  );
};

export const PublicHomepage: React.FC = () => {
  const navigate = useNavigate();
  const { data: properties, isLoading, error } = useProperties();

  const handlePropertyClick = (propertyId: string) => {
    navigate(`/reviews/${propertyId}`);
  };

  // Calculate overall statistics
  const overallStats = properties ? {
    totalProperties: properties.length,
    totalReviews: properties.reduce((acc, prop) => acc + prop.reviewStats.selectedReviews, 0),
    averageRating: properties.length > 0 
      ? properties.reduce((acc, prop) => acc + prop.reviewStats.averageRating, 0) / properties.length
      : 0,
    topRatedProperties: properties.filter(prop => prop.reviewStats.averageRating >= 4.5).length,
  } : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="animate-pulse space-y-8">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-80 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Unable to Load Properties</h1>
          <p className="text-gray-600 mb-8">
            We're experiencing technical difficulties. Please try again later.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="text-xl font-bold text-gray-900">Flex Living</div>
            <div className="flex items-center space-x-6 text-sm">
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors">
                Properties
              </a>
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors">
                About
              </a>
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors">
                Contact
              </a>
              <a
                href="/dashboard"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Manager Login
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Premium Serviced Accommodations
            <span className="block text-blue-200 mt-2">in the Heart of London</span>
          </h1>
          <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
            Discover what our guests are saying about their exceptional stays at Flex Living properties. 
            Real reviews from real guests who've experienced our premium accommodations.
          </p>
          
          {overallStats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
              <div className="bg-white bg-opacity-10 rounded-lg p-6 backdrop-blur-sm">
                <div className="text-3xl font-bold mb-2">{overallStats.totalProperties}</div>
                <div className="text-blue-200">Premium Properties</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-6 backdrop-blur-sm">
                <div className="text-3xl font-bold mb-2">{overallStats.totalReviews}</div>
                <div className="text-blue-200">Guest Reviews</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-6 backdrop-blur-sm">
                <div className="text-3xl font-bold mb-2">{overallStats.averageRating.toFixed(1)}</div>
                <div className="text-blue-200">Average Rating</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-6 backdrop-blur-sm">
                <div className="text-3xl font-bold mb-2">{overallStats.topRatedProperties}</div>
                <div className="text-blue-200">Top Rated</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Properties Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Our Properties & Guest Reviews
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Browse our collection of premium serviced accommodations and see what our guests 
              have to say about their experiences.
            </p>
          </div>

          {properties && properties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {properties
                .sort((a, b) => b.reviewStats.averageRating - a.reviewStats.averageRating)
                .map((property) => (
                  <PublicPropertyCard
                    key={property.id}
                    property={property}
                    onClick={() => handlePropertyClick(property.id)}
                  />
                ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No properties available</h3>
              <p className="text-gray-500">
                We're currently updating our property listings. Please check back soon.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Trust Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Guests Choose Flex Living
            </h2>
            <p className="text-lg text-gray-600">
              Our commitment to excellence shows in every review
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Award className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Premium Quality</h3>
              <p className="text-gray-600">
                Consistently rated 4+ stars across all our properties for cleanliness, 
                comfort, and exceptional service.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Guest Satisfaction</h3>
              <p className="text-gray-600">
                Over 90% of our guests recommend us to friends and family, 
                with many returning for future stays.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Transparent Reviews</h3>
              <p className="text-gray-600">
                All reviews are from verified guests who have stayed at our properties, 
                ensuring authentic and trustworthy feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-2xl font-bold mb-4">Flex Living</h3>
              <p className="text-gray-400 mb-6 max-w-md">
                Premium serviced accommodations in London's most desirable locations. 
                Experience the perfect blend of comfort, style, and convenience.
              </p>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Star className="w-5 h-5 text-yellow-400 fill-current" />
                  <span className="font-semibold">
                    {overallStats?.averageRating.toFixed(1)} Average Rating
                  </span>
                </div>
                <div className="text-gray-400">|</div>
                <div>{overallStats?.totalReviews} Guest Reviews</div>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Our Properties</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Guest Reviews</a></li>
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Booking Terms</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="/dashboard" className="hover:text-white transition-colors">Manager Portal</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 mt-8 text-center text-gray-400">
            <p>&copy; 2024 Flex Living. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
