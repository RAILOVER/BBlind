import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { AvatarConfig, AvatarReaction } from '@/types';
import { theme } from '@/theme';
import {
  buildAvatar3DScene,
  renderAvatar3DFrameToCanvas,
  renderAvatar3DSnapshot,
} from '@/lib/avatar3dEngine';

interface PersepolisAvatarProps {
  config: AvatarConfig;
  size?: number;
  reaction?: AvatarReaction;
  animated?: boolean;
  showFrame?: boolean;
  label?: string;
}

const REACTION_BADGES: Record<Exclude<AvatarReaction, 'idle'>, string> = {
  laugh: 'HAHA!',
  love: '♥',
  shock: '?!',
  cool: 'COOL',
  wave: 'HEY!',
};

function WebAvatar3DCanvas({
  config,
  size,
  reaction,
  animated,
}: {
  config: AvatarConfig;
  size: number;
  reaction: AvatarReaction;
  animated: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reactionRef = useRef<AvatarReaction>(reaction);

  useEffect(() => {
    reactionRef.current = reaction;
  }, [reaction]);

  const pixelSize = Math.min(320, Math.max(160, Math.round(size * 2)));
  const configKey = JSON.stringify(config);

  // Static 3D snapshot mode (used in Shop / Contacts lists for instant 60fps scroll)
  const snapshotUri = useMemo(
    () => (!animated ? renderAvatar3DSnapshot(config, pixelSize) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animated, configKey, pixelSize]
  );

  // Live animated 3D mode (used in Chat stage & Avatar Creator)
  const builtScene = useMemo(
    () => (animated ? buildAvatar3DScene(config) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animated, configKey]
  );

  useEffect(() => {
    if (!animated || !builtScene || !canvasRef.current) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      if (canvasRef.current) {
        renderAvatar3DFrameToCanvas(
          canvasRef.current,
          builtScene,
          (now - start) / 1000,
          reactionRef.current,
          pixelSize
        );
      }
      rafId = requestAnimationFrame(tick);
    };

    // Draw first frame synchronously so headless/initial paint is never blank
    renderAvatar3DFrameToCanvas(canvasRef.current, builtScene, 0.25, reactionRef.current, pixelSize);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animated, builtScene, pixelSize]);

  if (!animated && snapshotUri) {
    return (
      <Image
        source={{ uri: snapshotUri }}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    );
  }

  return React.createElement('canvas', {
    ref: canvasRef,
    width: pixelSize,
    height: pixelSize,
    style: {
      width: size,
      height: size,
      display: 'block',
    },
  });
}

export function PersepolisAvatar({
  config,
  size = 140,
  reaction = 'idle',
  animated = true,
  showFrame = true,
  label,
}: PersepolisAvatarProps) {
  return (
    <View style={[styles.wrap, { width: size }]}>
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: size * 0.2,
            borderWidth: showFrame ? 2.5 : 0,
          },
          showFrame && theme.shadow.ink,
        ]}
      >
        {Platform.OS === 'web' ? (
          <WebAvatar3DCanvas
            config={config}
            size={size}
            reaction={reaction}
            animated={animated}
          />
        ) : (
          <View style={styles.nativeFallback}>
            <Text style={styles.nativeText}>3D</Text>
          </View>
        )}

        {reaction !== 'idle' && (
          <View style={styles.reactionBubble}>
            <Text style={styles.reactionText}>{REACTION_BADGES[reaction]}</Text>
          </View>
        )}
      </View>

      {label ? (
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  frame: {
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.paper,
    overflow: 'hidden',
    position: 'relative',
  },
  nativeFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paperAlt,
  },
  nativeText: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  reactionBubble: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: theme.colors.ink,
    borderWidth: 2,
    borderColor: theme.colors.paper,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reactionText: {
    color: theme.colors.paper,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  label: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: 0.4,
  },
});
