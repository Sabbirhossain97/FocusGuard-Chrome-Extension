
import React, { useState } from 'react';
import { Plus, Timer, Globe, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

const AddBlockSite = () => {
  const [url, setUrl] = useState('');
  const [timer, setTimer] = useState('');
  const [isBlocking, setIsBlocking] = useState(false);
  const { toast } = useToast();

  const extractDomain = (url: string): string => {
    try {
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const blockSite = async () => {
    if (!url.trim()) {
      toast({
        title: "Error",
        description: "Please enter a website URL",
        variant: "destructive"
      });
      return;
    }

    setIsBlocking(true);
    const domain = extractDomain(url.trim());
    const timerMinutes = timer ? parseInt(timer) : null;

    if (typeof window !== 'undefined' && window.chrome?.runtime?.sendMessage) {
      try {
        window.chrome.runtime.sendMessage({
          action: 'blockSite',
          domain,
          timer: timerMinutes
        }, (response) => {
          if (window.chrome?.runtime?.lastError) {
            console.log('Chrome runtime error:', window.chrome.runtime.lastError);
            showFallbackMessage(domain, timerMinutes);
            setIsBlocking(false);
            return;
          }
          if (response && response.success) {
            toast({
              title: "Site Blocked! 🛡️",
              description: `${domain} has been blocked${timerMinutes ? ` for ${timerMinutes} minutes` : ' permanently'}`,
            });
            setUrl('');
            setTimer('');
          } else {
            toast({
              title: "Error",
              description: "Failed to block site",
              variant: "destructive"
            });
          }
          setIsBlocking(false);
        });
      } catch (error) {
        console.log('Extension API not available');
        showFallbackMessage(domain, timerMinutes);
        setIsBlocking(false);
      }
    } else {
      showFallbackMessage(domain, timerMinutes);
      setIsBlocking(false);
    }
  };

  const showFallbackMessage = (domain: string, timerMinutes: number | null) => {
    toast({
      title: "Demo Mode 🚀",
      description: `Would block ${domain}${timerMinutes ? ` for ${timerMinutes} minutes` : ' permanently'} in extension`,
    });
    setUrl('');
    setTimer('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      blockSite();
    }
  };

  return (
    <Card className="w-full bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-blue-800">
          <Shield className="w-5 h-5" />
          Block Website
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="website" className="text-sm font-medium text-gray-700">
            Website URL
          </Label>
          <div className="relative mt-1">
            <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              id="website"
              type="text"
              placeholder="example.com or https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10 border-blue-200 focus:border-blue-400 focus:ring-blue-400"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="timer" className="text-sm font-medium text-gray-700">
            Timer (optional)
          </Label>
          <div className="relative mt-1">
            <Timer className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              id="timer"
              type="number"
              placeholder="Minutes (leave empty for permanent)"
              value={timer}
              onChange={(e) => setTimer(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10 border-blue-200 focus:border-blue-400 focus:ring-blue-400"
              min="1"
            />
          </div>
        </div>

        <Button
          onClick={blockSite}
          disabled={isBlocking}
          className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 disabled:opacity-50"
        >
          {isBlocking ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Blocking...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Block Site
            </div>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AddBlockSite;
