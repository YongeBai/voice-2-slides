import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PresentationRecord } from "@shared/schema";
import { Trash2, Eye, Calendar, ExternalLink } from "lucide-react";
import { format } from "date-fns";

interface SavedPresentationsProps {
  onViewPresentation: (presentation: PresentationRecord) => void;
}

export default function SavedPresentations({ onViewPresentation }: SavedPresentationsProps) {
  const queryClient = useQueryClient();

  const { data: presentations, isLoading, error } = useQuery({
    queryKey: ['/api/presentations'],
    queryFn: async () => {
      const response = await fetch('/api/presentations');
      if (!response.ok) {
        throw new Error('Failed to fetch presentations');
      }
      return response.json() as Promise<PresentationRecord[]>;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/presentations/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete presentation');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/presentations'] });
    },
  });

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this presentation?')) {
      deleteMutation.mutate(id);
    }
  };

  const exportToGoogleSlides = async (presentation: PresentationRecord) => {
    try {
      // Check if we have an access token from URL (after OAuth)
      const urlParams = new URLSearchParams(window.location.search);
      let accessToken = urlParams.get('access_token');
      
      if (!accessToken) {
        // Check localStorage for previously stored token
        accessToken = localStorage.getItem('google_access_token');
      }
      
      if (!accessToken) {
        // Redirect to Google OAuth
        window.location.href = '/auth/google';
        return;
      }
      
      // Store token for future use
      localStorage.setItem('google_access_token', accessToken);
      
      // Remove token from URL for cleaner appearance
      if (urlParams.has('access_token')) {
        const newUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
      }
      
      // Call API to create Google Slides presentation
      const response = await fetch('/api/create-google-slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          accessToken: accessToken,
          presentationId: presentation.id,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create Google Slides presentation');
      }
      
      const { url } = await response.json();
      
      // Open the Google Slides presentation in a new tab
      window.open(url, '_blank');
      
    } catch (error) {
      console.error('Error exporting to Google Slides:', error);
      
      // If authentication error, clear stored token and retry
      if (error instanceof Error && error.message.includes('authentication')) {
        localStorage.removeItem('google_access_token');
        alert('Authentication expired. Please try again.');
        window.location.href = '/auth/google';
      } else {
        alert(`Failed to export to Google Slides: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading presentations...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="text-center">
            <p className="text-red-600">Failed to load presentations</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-secondary mb-4">Saved Presentations</h2>
        <p className="text-lg text-gray-600">
          View, manage, and export your previously created presentations
        </p>
      </div>

      {presentations && presentations.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Eye className="text-gray-400 text-2xl" />
          </div>
          <h3 className="text-xl font-semibold text-secondary mb-2">No presentations yet</h3>
          <p className="text-gray-600 mb-6">Create your first presentation from audio to see it here</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {presentations?.map((presentation) => (
            <div
              key={presentation.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              data-testid={`presentation-card-${presentation.id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-secondary truncate" data-testid={`presentation-title-${presentation.id}`}>
                  {presentation.title}
                </h3>
                <button
                  onClick={() => handleDelete(presentation.id)}
                  disabled={deleteMutation.isPending}
                  className="text-gray-400 hover:text-red-500 transition-colors p-1"
                  data-testid={`button-delete-${presentation.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center text-sm text-gray-500 mb-4">
                <Calendar className="w-4 h-4 mr-2" />
                <span data-testid={`presentation-date-${presentation.id}`}>
                  {format(new Date(presentation.createdAt), 'MMM d, yyyy')}
                </span>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600">
                  {Array.isArray(presentation.slides) ? presentation.slides.length : 0} slides
                </p>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => onViewPresentation(presentation)}
                  className="flex-1 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors font-medium flex items-center justify-center space-x-2"
                  data-testid={`button-view-${presentation.id}`}
                >
                  <Eye className="w-4 h-4" />
                  <span>View</span>
                </button>
                <button
                  onClick={() => exportToGoogleSlides(presentation)}
                  className="flex-1 bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent/90 transition-colors font-medium flex items-center justify-center space-x-2"
                  data-testid={`button-export-${presentation.id}`}
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Export</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}