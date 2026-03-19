'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

export function useRealtime() {
  const queryClient = useQueryClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    // Subscribe to changes on the citizen_telemetry table
    const channel = supabase
      .channel('rakshak-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'citizen_telemetry',
        },
        (payload) => {
          console.log('[Realtime] Change detected:', payload.eventType);

          // Invalidate hotspots query → React Query will refetch automatically
          queryClient.invalidateQueries({ queryKey: ['hotspots'] });

          if (payload.eventType === 'INSERT') {
            const category = (payload.new as { category?: string })?.category;
            if (category && category !== 'user_ping') {
              toast(`🚨 New ${category} incident reported`, {
                style: {
                  background: '#1a0a0a',
                  color: '#ff4444',
                  border: '1px solid #ff444440',
                  fontFamily: 'monospace',
                },
                icon: '⚠️',
                duration: 4000,
              });
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[Realtime] ✅ Connected to Supabase Realtime');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[Realtime] ❌ Connection error');
        }
      });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [queryClient]);
}
