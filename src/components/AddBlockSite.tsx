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
  const [urlError, setUrlError] = useState<string | null>(null);
  const { toast } = useToast();

  const validateAndExtractDomain = (url: string): { isValid: boolean; domain: string } => {
    try {
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }

      const urlObj = new URL(url);

      if (!urlObj.hostname) {
        return { isValid: false, domain: '' };
      }

      const tld = urlObj.hostname.split('.').pop();
      if (!tld || tld.length < 2) {
        return { isValid: false, domain: '' };
      }

      return { isValid: true, domain: urlObj.hostname };
    } catch {
      return { isValid: false, domain: '' };
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    setUrl(newUrl);

    if (!newUrl.trim()) {
      setUrlError(null);
      return;
    }

    const { isValid } = validateAndExtractDomain(newUrl);
    setUrlError(isValid ? null : 'Please enter a valid URL (e.g., example.com)');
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

    const { isValid, domain } = validateAndExtractDomain(url.trim());
    if (!isValid) {
      toast({
        title: "Error",
        description: "Please enter a valid website URL",
        variant: "destructive"
      });
      return;
    }

    setIsBlocking(true);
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
            setUrlError(null);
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
        <CardTitle className="flex items-center gap-2 text-blue-800 text-lg">
          <Shield className="w-4 h-4" />
          Block Website
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label htmlFor="website" className="text-xs font-medium text-gray-700">
            Website URL
          </Label>
          <div className="relative mt-1">
            <Globe className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-3 h-3" />
            <Input
              id="website"
              type="url"
              placeholder="https://www.example.com"
              value={url}
              onChange={handleUrlChange}
              onKeyPress={handleKeyPress}
              className={`pl-7 text-sm h-8 placeholder:text-xs border border-blue-200 focus:border-blue-400 ${urlError ? 'border-red-300 focus:border-red-400 focus:ring-red-400' : ''
                }`}
            />
            {urlError && (
              <p className="mt-1 text-xs text-red-500">{urlError}</p>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="timer" className="text-xs font-medium text-gray-700">
            Timer (optional)
          </Label>
          <div className="relative mt-1">
            <Timer className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-3 h-3" />
            <Input
              id="timer"
              type="number"
              placeholder="Minutes"
              value={timer}
              onChange={(e) => setTimer(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-7 text-sm h-8 placeholder:text-xs border-blue-200 focus:border-blue-400 focus:ring-blue-400"
              min="1"
            />
          </div>
        </div>

        <Button
          onClick={blockSite}
          disabled={isBlocking}
          className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium text-sm h-8 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 disabled:opacity-50"
        >
          {isBlocking ? (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Blocking...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Plus className="w-3 h-3" />
              Block Site
            </div>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AddBlockSite;
