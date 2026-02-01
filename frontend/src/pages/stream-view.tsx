import { useEffect, useState } from 'react';
import { useRoute } from 'wouter';
import StreamViewer from '@/components/StreamViewer';
import { AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function StreamViewPage() {
  // Try to match the route with streamId first, then fallback to without streamId
  const [, paramsWithId] = useRoute('/video/streams/:streamId/:encodedWhipUrl');
  const [, paramsWithoutId] = useRoute('/video/streams/:encodedWhipUrl');
  
  const params = paramsWithId || paramsWithoutId;
  const streamId = paramsWithId?.streamId ? parseInt(paramsWithId.streamId, 10) : undefined;
  
  const [whipUrl, setWhipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params?.encodedWhipUrl) {
      try {
        // Decode the WHIP URL from base64
        const decoded = atob(params.encodedWhipUrl);
        setWhipUrl(decoded);
      } catch (err) {
        console.error('Failed to decode WHIP URL:', err);
        setError('Invalid stream URL');
      }
    } else {
      setError('No stream URL provided');
    }
  }, [params]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="max-w-md p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-red-500">Error</h2>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (!whipUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="max-w-md p-8">
          <div className="text-center">
            <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading stream...</p>
          </div>
        </Card>
      </div>
    );
  }

  return <StreamViewer whipUrl={whipUrl} streamId={streamId} />;
}


