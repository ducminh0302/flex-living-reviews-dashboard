import React, { useState, useMemo } from 'react';
import { Star, Eye, EyeOff, Search, Filter, ChevronDown } from 'lucide-react';
import { HostawayReview } from '../types/api';
import { useToggleReviewDisplay } from '../hooks/useApi';

interface ReviewsTableProps {
  reviews: HostawayReview[];
  loading?: boolean;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
  onFiltersChange?: (filters: any) => void;
}

interface TableFilters {
  search: string;
  rating: { min: number; max: number };
  category: string;
  channel: string;
  selectedForDisplay: string; // 'all' | 'selected' | 'unselected'
  dateRange: { from: string; to: string };
}

export const ReviewsTable: React.FC<ReviewsTableProps> = ({
  reviews,
  loading = false,
  pagination,
  onPageChange,
  onFiltersChange,
}) => {
  const [selectedReviews, setSelectedReviews] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<TableFilters>({
    search: '',
    rating: { min: 1, max: 5 },
    category: '',
    channel: '',
    selectedForDisplay: 'all',
    dateRange: { from: '', to: '' },
  });

  const toggleReviewMutation = useToggleReviewDisplay();

  // Extract unique values for filter options
  const filterOptions = useMemo(() => {
    const categories = new Set<string>();
    const channels = new Set<string>();

    reviews.forEach(review => {
      review.reviewCategory.forEach(cat => categories.add(cat.category));
      if (review.channel) channels.add(review.channel);
    });

    return {
      categories: Array.from(categories),
      channels: Array.from(channels),
    };
  }, [reviews]);

  // Filter reviews based on current filters
  const filteredReviews = useMemo(() => {
    return reviews.filter(review => {
      // Search filter
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        const matchesSearch = 
          review.publicReview.toLowerCase().includes(searchTerm) ||
          review.guestName.toLowerCase().includes(searchTerm) ||
          review.listingName.toLowerCase().includes(searchTerm);
        if (!matchesSearch) return false;
      }

      // Rating filter
      if (review.rating !== null) {
        if (review.rating < filters.rating.min || review.rating > filters.rating.max) {
          return false;
        }
      }

      // Category filter
      if (filters.category) {
        const hasCategory = review.reviewCategory.some(cat => cat.category === filters.category);
        if (!hasCategory) return false;
      }

      // Channel filter
      if (filters.channel && review.channel !== filters.channel) {
        return false;
      }

      // Display status filter
      if (filters.selectedForDisplay !== 'all') {
        const isSelected = review.selectedForDisplay;
        if (filters.selectedForDisplay === 'selected' && !isSelected) return false;
        if (filters.selectedForDisplay === 'unselected' && isSelected) return false;
      }

      // Date range filter
      if (filters.dateRange.from || filters.dateRange.to) {
        const reviewDate = new Date(review.submittedAt);
        if (filters.dateRange.from && reviewDate < new Date(filters.dateRange.from)) {
          return false;
        }
        if (filters.dateRange.to && reviewDate > new Date(filters.dateRange.to)) {
          return false;
        }
      }

      return true;
    });
  }, [reviews, filters]);

  const handleFilterChange = (key: keyof TableFilters, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  };

  const handleSelectAll = () => {
    if (selectedReviews.size === filteredReviews.length) {
      setSelectedReviews(new Set());
    } else {
      setSelectedReviews(new Set(filteredReviews.map(r => r.reviewId)));
    }
  };

  const handleSelectReview = (reviewId: string) => {
    const newSelection = new Set(selectedReviews);
    if (newSelection.has(reviewId)) {
      newSelection.delete(reviewId);
    } else {
      newSelection.add(reviewId);
    }
    setSelectedReviews(newSelection);
  };

  const handleToggleReview = async (reviewId: string, selectedForDisplay: boolean) => {
    try {
      await toggleReviewMutation.mutateAsync({ reviewId, selectedForDisplay });
    } catch (error) {
      console.error('Failed to toggle review display:', error);
    }
  };

  const handleBulkToggle = async (selectedForDisplay: boolean) => {
    const reviewIds = Array.from(selectedReviews);
    for (const reviewId of reviewIds) {
      try {
        await handleToggleReview(reviewId, selectedForDisplay);
      } catch (error) {
        console.error(`Failed to toggle review ${reviewId}:`, error);
      }
    }
    setSelectedReviews(new Set());
  };

  const renderStars = (rating: number | null) => {
    if (rating === null) return <span className="text-gray-400">N/A</span>;
    
    return (
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={`w-4 h-4 ${
              index < Math.floor(rating)
                ? 'text-yellow-400 fill-current'
                : 'text-gray-300'
            }`}
          />
        ))}
        <span className="ml-1 text-sm text-gray-600">{rating.toFixed(1)}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="animate-pulse space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-16 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Table Header with Controls */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Reviews ({filteredReviews.length})
          </h3>
          <div className="flex items-center space-x-2">
            {selectedReviews.size > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  {selectedReviews.size} selected
                </span>
                <button
                  onClick={() => handleBulkToggle(true)}
                  className="px-3 py-1 bg-green-100 text-green-700 rounded-md text-sm hover:bg-green-200 transition-colors"
                >
                  Show Selected
                </button>
                <button
                  onClick={() => handleBulkToggle(false)}
                  className="px-3 py-1 bg-red-100 text-red-700 rounded-md text-sm hover:bg-red-200 transition-colors"
                >
                  Hide Selected
                </button>
              </div>
            )}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search reviews, guests, or properties..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {/* Rating Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rating Range
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={filters.rating.min}
                    onChange={(e) => handleFilterChange('rating', { 
                      ...filters.rating, 
                      min: parseInt(e.target.value) 
                    })}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                  <span className="text-gray-500">to</span>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={filters.rating.max}
                    onChange={(e) => handleFilterChange('rating', { 
                      ...filters.rating, 
                      max: parseInt(e.target.value) 
                    })}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                >
                  <option value="">All Categories</option>
                  {filterOptions.categories.map(category => (
                    <option key={category} value={category}>
                      {category.replace('_', ' ').charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Channel Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Channel
                </label>
                <select
                  value={filters.channel}
                  onChange={(e) => handleFilterChange('channel', e.target.value)}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                >
                  <option value="">All Channels</option>
                  {filterOptions.channels.map(channel => (
                    <option key={channel} value={channel}>
                      {channel.charAt(0).toUpperCase() + channel.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Display Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Display Status
                </label>
                <select
                  value={filters.selectedForDisplay}
                  onChange={(e) => handleFilterChange('selectedForDisplay', e.target.value)}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                >
                  <option value="all">All Reviews</option>
                  <option value="selected">Published</option>
                  <option value="unselected">Hidden</option>
                </select>
              </div>

              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={filters.dateRange.from}
                  onChange={(e) => handleFilterChange('dateRange', { 
                    ...filters.dateRange, 
                    from: e.target.value 
                  })}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={filters.dateRange.to}
                  onChange={(e) => handleFilterChange('dateRange', { 
                    ...filters.dateRange, 
                    to: e.target.value 
                  })}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                />
              </div>
            </div>

            {/* Clear Filters */}
            <div className="flex justify-end">
              <button
                onClick={() => {
                  const defaultFilters: TableFilters = {
                    search: '',
                    rating: { min: 1, max: 5 },
                    category: '',
                    channel: '',
                    selectedForDisplay: 'all',
                    dateRange: { from: '', to: '' },
                  };
                  setFilters(defaultFilters);
                  onFiltersChange?.(defaultFilters);
                }}
                className="px-3 py-1 text-gray-600 hover:text-gray-900 text-sm"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <input
                  type="checkbox"
                  checked={selectedReviews.size === filteredReviews.length && filteredReviews.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Guest & Property
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rating
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Review
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredReviews.map((review) => (
              <tr key={review.reviewId} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={selectedReviews.has(review.reviewId)}
                    onChange={() => handleSelectReview(review.reviewId)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {review.guestName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {review.listingName}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {renderStars(review.rating)}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900 max-w-xs truncate">
                    {review.publicReview}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {review.reviewCategory.length} categories
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(review.submittedAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    review.selectedForDisplay
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {review.selectedForDisplay ? 'Published' : 'Hidden'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button
                    onClick={() => handleToggleReview(review.reviewId, !review.selectedForDisplay)}
                    disabled={toggleReviewMutation.isPending}
                    className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      review.selectedForDisplay
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    } disabled:opacity-50`}
                  >
                    {review.selectedForDisplay ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-1" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-1" />
                        Show
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onPageChange?.(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              Previous
            </button>
            <span className="text-sm text-gray-700">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => onPageChange?.(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredReviews.length === 0 && !loading && (
        <div className="p-8 text-center">
          <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews found</h3>
          <p className="text-gray-500">
            Try adjusting your filters or search terms to find reviews.
          </p>
        </div>
      )}
    </div>
  );
};
