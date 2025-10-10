import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, Play, Trash2, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Movie {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  uploadDate: string;
}

export default function GlobalManagerStreams() {
  const [movies, setMovies] = useState<Movie[]>([
    {
      id: "1",
      title: "Sample Movie 1",
      thumbnail: "/api/placeholder/400/225",
      duration: "2:15:30",
      uploadDate: "2025-10-01",
    },
    {
      id: "2",
      title: "Sample Movie 2",
      thumbnail: "/api/placeholder/400/225",
      duration: "1:45:20",
      uploadDate: "2025-10-05",
    },
    {
      id: "3",
      title: "Sample Movie 3",
      thumbnail: "/api/placeholder/400/225",
      duration: "2:30:45",
      uploadDate: "2025-10-08",
    },
  ]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      
      // Validate file type
      const validTypes = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: "Please upload a video file (MP4, WebM, OGG, or MOV)",
          variant: "destructive",
        });
        return;
      }

      // Create a new movie entry
      const newMovie: Movie = {
        id: Date.now().toString(),
        title: file.name.replace(/\.[^/.]+$/, ""),
        thumbnail: "/api/placeholder/400/225",
        duration: "0:00:00", // Would be determined after processing
        uploadDate: new Date().toISOString().split('T')[0],
      };

      setMovies([newMovie, ...movies]);
      
      toast({
        title: "Upload started",
        description: `Uploading ${file.name}...`,
      });

      // In a real implementation, you would upload the file to the backend here
      // For now, we'll just simulate a successful upload
      setTimeout(() => {
        toast({
          title: "Upload successful",
          description: `${file.name} has been uploaded successfully`,
        });
      }, 2000);

      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDeleteMovie = (movieId: string) => {
    setMovies(movies.filter(movie => movie.id !== movieId));
    toast({
      title: "Movie deleted",
      description: "The movie has been removed",
    });
  };

  const handlePlayMovie = (movieId: string) => {
    const movie = movies.find(m => m.id === movieId);
    toast({
      title: "Playing movie",
      description: movie ? `Now playing: ${movie.title}` : "Loading...",
    });
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header with Upload Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tenant Media</h2>
          <p className="text-muted-foreground mt-1">
            Manage and upload movies for your tenants
          </p>
        </div>
        
        {/* Upload Button - Top Right */}
        <Button 
          onClick={handleUploadClick}
          size="lg"
          className="gap-2"
        >
          <Upload className="w-5 h-5" />
          Upload Movie
        </Button>
        
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Movies Grid */}
      {movies.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Video className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No movies uploaded yet</h3>
            <p className="text-muted-foreground mb-4">
              Upload your first movie to get started
            </p>
            <Button onClick={handleUploadClick}>
              <Upload className="w-4 h-4 mr-2" />
              Upload Movie
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {movies.map((movie) => (
            <Card 
              key={movie.id} 
              className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
            >
              <div className="relative aspect-video bg-muted">
                <img
                  src={movie.thumbnail}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback for broken images
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handlePlayMovie(movie.id)}
                  >
                    <Play className="w-6 h-6" />
                  </Button>
                </div>
                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                  {movie.duration}
                </div>
              </div>
              
              <CardContent className="p-4">
                <h3 className="font-semibold text-base truncate mb-2">
                  {movie.title}
                </h3>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Uploaded {movie.uploadDate}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteMovie(movie.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

