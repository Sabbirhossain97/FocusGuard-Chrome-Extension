import React, { useState } from 'react';
import { Plus, Timer, Globe, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { isValidDomain, normalizeDomain } from '@/lib/domain';
import { blockSite as persistBlockedSite } from '@/lib/focusGuardApi';

const AddBlockSite = () => {
  const [url, setUrl] = useState('');
  const [timer, setTimer] = useState('');
  const [isBlocking, setIsBlocking] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [timerError, setTimerError] = useState<string | null>(null);
  const { toast } = useToast();

  const validateUrl = (value: string) => {
    const domain = normalizeDomain(value);
    return isValidDomain(domain);
  };

  const parseTimerMinutes = (value: string): number | null | 'invalid' => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const minutes = Number(trimmed);
    if (!Number.isInteger(minutes) || minutes < 1) return 'invalid';
    return minutes;
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    setUrl(newUrl);

    if (!newUrl.trim()) {
      setUrlError(null);
      return;
    }

    setUrlError(validateUrl(newUrl) ? null : 'Please enter a valid URL (e.g., example.com)');
  };

  const handleTimerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTimer = e.target.value;
    setTimer(nextTimer);
    if (!nextTimer.trim()) {
      setTimerError(null);
      return;
    }
    setTimerError(parseTimerMinutes(nextTimer) === 'invalid' ? 'Enter a whole number of minutes (1 or more)' : null);
  };

  const blockSite = async () => {
    if (!url.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a website URL',
        variant: 'destructive',
      });
      return;
    }

    const domain = normalizeDomain(url.trim());
    if (!isValidDomain(domain)) {
      toast({
        title: 'Error',
        description: 'Please enter a valid website URL',
        variant: 'destructive',
      });
      return;
    }

    const timerMinutes = parseTimerMinutes(timer);
    if (timerMinutes === 'invalid') {
      setTimerError('Enter a whole number of minutes (1 or more)');
      toast({
        title: 'Error',
        description: 'Timer must be a whole number of minutes',
        variant: 'destructive',
      });
      return;
    }

    setIsBlocking(true);
    try {
      await persistBlockedSite(domain, timerMinutes);
      toast({
        title: 'Site Blocked! 🛡️',
        description: `${domain} has been blocked${timerMinutes ? ` for ${timerMinutes} minutes` : ' permanently'}`,
      });
      setUrl('');
      setTimer('');
      setUrlError(null);
      setTimerError(null);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to block site',
        variant: 'destructive',
      });
    } finally {
      setIsBlocking(false);
    }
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
              type="text"
              inputMode="url"
              placeholder="https://www.example.com"
              value={url}
              onChange={handleUrlChange}
              onKeyPress={handleKeyPress}
              className={`pl-7 text-sm h-8 placeholder:text-xs border border-blue-200 focus:border-blue-400 ${
                urlError ? 'border-red-300 focus:border-red-400 focus:ring-red-400' : ''
              }`}
            />
            {urlError && <p className="mt-1 text-xs text-red-500">{urlError}</p>}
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
              onChange={handleTimerChange}
              onKeyPress={handleKeyPress}
              className={`pl-7 text-sm h-8 placeholder:text-xs border-blue-200 focus:border-blue-400 focus:ring-blue-400 ${
                timerError ? 'border-red-300 focus:border-red-400 focus:ring-red-400' : ''
              }`}
              min="1"
              step="1"
            />
            {timerError && <p className="mt-1 text-xs text-red-500">{timerError}</p>}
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
