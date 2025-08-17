import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, BarChart3, Table, Globe } from 'lucide-react';
import { useProperty, useHostawayReviews } from '../hooks/useApi';
import { ReviewsTable } from '../components/ReviewsTable';
import { ReviewCharts } from '../components/ReviewCharts';

export const PropertyManagement: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'table' | 'charts'>('table');
  const { data: property, isLoading: propertyLoading } = useProperty(id || '');
  const { 
    data: reviewsData, 
    isLoading: reviewsLoading
  } = useHostawayReviews({
    propertyId: id,
    page: currentPage,
    limit: 20,
  });

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleFiltersChange = (_newFilters: any) => {
    // TODO: Implement filters functionality
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleExport = () => {
    // TODO: Implement export functionality
    console.log('Export reviews for property:', id);
    alert('Export functionality coming soon!');
  };

  if (propertyLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Property Not Found</h2>
        <p className="text-gray-600 mb-4">
          The property you're looking for doesn't exist or has been removed.
        </p>
        <button
          onClick={() => navigate('/')}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const reviews = reviewsData?.reviews || [];
  const pagination = reviewsData?.pagination;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="h-6 border-l border-gray-300" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{property.name}</h1>
            {property.address && (
              <p className="text-gray-600">{property.address}</p>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate(`/property/${id}/unified-reviews`)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            title="View unified reviews from all sources"
          >
            <Globe className="w-4 h-4" />
            <span>Unified Reviews</span>
          </button>

          <button
            onClick={handleExport}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Property Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {property.reviewStats.totalReviews}
            </div>
            <div className="text-sm text-gray-500">Total Reviews</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-1">
              {property.reviewStats.selectedReviews}
            </div>
            <div className="text-sm text-gray-500">Published</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-600 mb-1">
              {property.reviewStats.averageRating.toFixed(1)}
            </div>
            <div className="text-sm text-gray-500">Average Rating</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-1">
              {property.reviewStats.totalReviews > 0 
                ? Math.round((property.reviewStats.selectedReviews / property.reviewStats.totalReviews) * 100)
                : 0
              }%
            </div>
            <div className="text-sm text-gray-500">Publication Rate</div>
          </div>
        </div>
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          Reviews Management
        </h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'table'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Table className="w-4 h-4" />
            <span>Table View</span>
          </button>
          <button
            onClick={() => setViewMode('charts')}
            className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'charts'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Charts View</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'table' ? (
        <ReviewsTable
          reviews={reviews}
          loading={reviewsLoading}
          pagination={pagination}
          onPageChange={handlePageChange}
          onFiltersChange={handleFiltersChange}
        />
      ) : (
        <ReviewCharts
          statistics={{
            totalReviews: property.reviewStats.totalReviews,
            averageRating: property.reviewStats.averageRating,
            categoryAverages: property.reviewStats.categoryAverages.reduce((acc, cat) => {
              acc[cat.category] = cat.average;
              return acc;
            }, {} as { [key: string]: number }),
            selectedForDisplay: property.reviewStats.selectedReviews,
            // TODO: Add rating distribution from API
          }}
          reviews={reviews}
        />
      )}
    </div>
  );
};
