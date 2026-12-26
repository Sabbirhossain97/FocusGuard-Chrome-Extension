import { useState, useEffect } from 'react';
import { Trash2, Timer, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getBlockedSites, unblockSite as persistUnblockSite, type BlockedSite } from '@/lib/focusGuardApi';

const BlockedSitesList = () => {
  const [blockedSites, setBlockedSites] = useState<BlockedSite[]>([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    loadBlockedSites();
    const interval = setInterval(() => {
      setNow(Date.now());
      loadBlockedSites();
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadBlockedSites = async () => {
    try {
      const sites = await getBlockedSites();
      setBlockedSites(sites);
    } catch (error) {
      console.log('Failed to load blocked sites:', error);
    }
  };

  const unblockSite = async (domain: string) => {
    try {
      await persistUnblockSite(domain);
      setBlockedSites((sites) => sites.filter((site) => site.domain !== domain));
    } catch (error) {
      console.log('Failed to unblock site:', error);
    }
  };

  const formatTimeLeft = (timer: number) => {
    const timeLeft = Math.max(0, timer - now);
    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);

    if (timeLeft <= 0) return 'Expired';
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="w-full bg-gradient-to-br from-white to-purple-50 border-purple-100">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-purple-800 text-lg">
          <Globe className="w-4 h-4 shrink-0" />
          Blocked Sites ({blockedSites.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {blockedSites.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <Globe className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No sites blocked yet</p>
            <p className="text-xs">Start by adding a website to block</p>
          </div>
        ) : (
          blockedSites.map((site) => (
            <div
              key={site.domain}
              className="flex items-center justify-between gap-2 p-2 bg-white rounded-lg border border-purple-100 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-800 text-sm truncate">{site.domain}</div>
                {site.timer ? (
                  <div className="flex items-center gap-1 text-xs text-orange-600 mt-1">
                    <Timer className="w-3 h-3 shrink-0" />
                    {formatTimeLeft(site.timer)}
                  </div>
                ) : (
                  <div className="text-xs text-purple-600 mt-1">Permanent</div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => unblockSite(site.domain)}
                aria-label={`Unblock ${site.domain}`}
                className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 shrink-0"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default BlockedSitesList;
