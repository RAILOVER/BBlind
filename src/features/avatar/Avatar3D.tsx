import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import {
  AppState,
  PanResponder,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useIsFocused } from 'expo-router';
import { buildAvatarScene, clearAvatarAssetCache, type BuiltAvatarScene } from './scene';
import type { AvatarMood, AvatarSpec } from './types';
import { AvatarPlaceholder } from './AvatarThumb';

type GLContext = Parameters<
  NonNullable<React.ComponentProps<typeof GLView>['onContextCreate']>
>[0];

export interface AvatarPartnerProps {
  spec: AvatarSpec;
  mood?: AvatarMood;
  speaking?: boolean;
  voiceLevel?: number;
}

interface AvatarStage {
  zoom: number;
  verticalOffset: number;
}

interface Avatar3DProps {
  spec: AvatarSpec;
  mood?: AvatarMood;
  talkingLevel?: number;
  speaking?: boolean;
  voiceLevel?: number;
  partner?: AvatarPartnerProps;
  stage?: AvatarStage;
  size: number;
  interactive?: boolean;
  fullBleed?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface AvatarGestureSurfaceProps {
  children: React.ReactNode;
  interactive: boolean;
  fullBleed: boolean;
  size: number;
  style?: StyleProp<ViewStyle>;
  onLayout: (width: number, height: number) => void;
  onDragStart: () => void;
  onDragMove: (dx: number, dy: number) => void;
}

const AvatarGestureSurface = memo(function AvatarGestureSurface({
  children,
  interactive,
  fullBleed,
  size,
  style,
  onLayout,
  onDragStart,
  onDragMove,
}: AvatarGestureSurfaceProps) {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => interactive,
        onMoveShouldSetPanResponder: () => interactive,
        onPanResponderGrant: onDragStart,
        onPanResponderMove: (_, gesture) => onDragMove(gesture.dx, gesture.dy),
      }),
    [interactive, onDragMove, onDragStart]
  );

  return (
    <View
      onLayout={(event) =>
        onLayout(event.nativeEvent.layout.width, event.nativeEvent.layout.height)
      }
      style={[
        styles.container,
        fullBleed ? StyleSheet.absoluteFill : { width: size, height: size },
        style,
      ]}
      {...(interactive ? panResponder.panHandlers : {})}
    >
      {children}
    </View>
  );
});

const Avatar3DComponent = ({
  spec,
  mood = 'neutral',
  talkingLevel = 0,
  speaking = false,
  voiceLevel,
  partner,
  stage,
  size,
  interactive = false,
  fullBleed = false,
  style,
}: Avatar3DProps) => {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const glRef = useRef<GLContext | null>(null);
  const builtRef = useRef<BuiltAvatarScene | null>(null);
  const frameRef = useRef<number | null>(null);
  const installRequestRef = useRef(0);
  const mountedRef = useRef(false);
  const canRenderRef = useRef(false);
  const sizeRef = useRef(size);
  const viewportRef = useRef({ width: size, height: size });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: 0, y: 0 });
  const currentPropsRef = useRef({
    spec,
    mood,
    talkingLevel,
    speaking,
    voiceLevel,
    partner,
    stage,
  });

  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(
    AppState.currentState === null || AppState.currentState === 'active'
  );
  const [loading, setLoading] = useState(true);
  const [showFallback, setShowFallback] = useState(false);
  const avatarKey = JSON.stringify([spec, partner?.spec ?? null, stage ?? null]);

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  const releaseGL = useCallback(() => {
    stopLoop();
    installRequestRef.current += 1;
    builtRef.current?.dispose();
    builtRef.current = null;
    rendererRef.current?.dispose();
    rendererRef.current = null;
    glRef.current = null;
  }, [stopLoop]);

  const startLoop = useCallback(() => {
    if (
      !mountedRef.current ||
      !canRenderRef.current ||
      frameRef.current !== null ||
      !rendererRef.current ||
      !glRef.current ||
      !builtRef.current
    ) {
      return;
    }

    const startedAt = performance.now();
    const renderFrame = (now: number) => {
      frameRef.current = null;
      if (!mountedRef.current || !canRenderRef.current) return;
      const built = builtRef.current;
      const activeRenderer = rendererRef.current;
      const activeGL = glRef.current;
      if (built && activeRenderer && activeGL) {
        built.update((now - startedAt) / 1000, rotationRef.current);
        activeRenderer.render(built.scene, built.camera);
        activeGL.endFrameEXP();
      }
      frameRef.current = requestAnimationFrame(renderFrame);
    };

    frameRef.current = requestAnimationFrame(renderFrame);
  }, []);

  const installScene = useCallback(async () => {
    if (!rendererRef.current || !glRef.current) return;
    const requestId = ++installRequestRef.current;
    setLoading(true);
    setShowFallback(false);

    try {
      let next: BuiltAvatarScene | null = null;
      for (let attempt = 0; attempt < 2 && !next; attempt += 1) {
        try {
          const current = currentPropsRef.current;
          next = await buildAvatarScene(current.spec, {
            partner: current.partner,
            stageZoom: current.stage?.zoom,
            stageOffset: current.stage?.verticalOffset,
          });
        } catch {
          clearAvatarAssetCache();
          if (attempt === 1) throw new Error('Avatar assets could not be loaded');
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
      }
      if (!next) throw new Error('Avatar scene could not be built');
      if (requestId !== installRequestRef.current) {
        next.dispose();
        return;
      }

      const gl = glRef.current;
      if (!gl) {
        next.dispose();
        return;
      }
      const width = gl.drawingBufferWidth || viewportRef.current.width || sizeRef.current;
      const height = gl.drawingBufferHeight || viewportRef.current.height || sizeRef.current;
      next.resize(width, height);
      next.setMood(currentPropsRef.current.mood);
      next.setSpeaking(
        currentPropsRef.current.speaking || currentPropsRef.current.talkingLevel > 0,
        currentPropsRef.current.voiceLevel ??
          (currentPropsRef.current.talkingLevel > 0
            ? currentPropsRef.current.talkingLevel
            : undefined)
      );
      const currentPartner = currentPropsRef.current.partner;
      next.setPartnerMood(currentPartner?.mood ?? 'neutral');
      next.setPartnerSpeaking(
        currentPartner?.speaking ?? false,
        currentPartner?.voiceLevel
      );
      const previous = builtRef.current;
      builtRef.current = next;
      previous?.dispose();
      setLoading(false);
      setShowFallback(false);
      startLoop();
    } catch {
      if (requestId === installRequestRef.current) {
        setLoading(false);
        setShowFallback(true);
      }
    }
  }, [startLoop]);

  const onLayout = useCallback(
    (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      viewportRef.current = { width, height };
      const gl = glRef.current;
      const renderer = rendererRef.current;
      const built = builtRef.current;
      if (!gl || !renderer || !built) return;
      const drawingWidth = gl.drawingBufferWidth || width;
      const drawingHeight = gl.drawingBufferHeight || height;
      renderer.setSize(drawingWidth, drawingHeight, false);
      built.resize(drawingWidth, drawingHeight);
    },
    []
  );

  const onContextCreate = useCallback(
    (gl: GLContext) => {
      glRef.current = gl;
      try {
        const width = gl.drawingBufferWidth || viewportRef.current.width || sizeRef.current;
        const height = gl.drawingBufferHeight || viewportRef.current.height || sizeRef.current;
        const canvasShim = {
          width,
          height,
          clientWidth: viewportRef.current.width || sizeRef.current,
          clientHeight: viewportRef.current.height || sizeRef.current,
          style: {
            width: `${viewportRef.current.width || sizeRef.current}px`,
            height: `${viewportRef.current.height || sizeRef.current}px`,
          },
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          getContext: () => gl,
        } as unknown as HTMLCanvasElement;
        const renderer = new THREE.WebGLRenderer({
          canvas: canvasShim,
          context: gl,
          antialias: true,
          alpha: true,
        });
        renderer.setPixelRatio(1);
        renderer.setSize(width, height, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.9;
        renderer.setClearColor(0x000000, 0);
        rendererRef.current = renderer;
        void installScene();
      } catch {
        rendererRef.current?.dispose();
        rendererRef.current = null;
        setLoading(false);
        setShowFallback(true);
      }
    },
    [installScene]
  );

  useEffect(() => {
    sizeRef.current = size;
  }, [size]);

  useEffect(() => {
    if (rendererRef.current && glRef.current) void installScene();
  }, [avatarKey, installScene]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      releaseGL();
    };
  }, [releaseGL]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    canRenderRef.current = isFocused && appActive;
    if (canRenderRef.current) {
      startLoop();
      return;
    }
    stopLoop();
    if (!isFocused) releaseGL();
  }, [appActive, isFocused, releaseGL, startLoop, stopLoop]);

  useEffect(() => {
    currentPropsRef.current = {
      spec,
      mood,
      talkingLevel,
      speaking,
      voiceLevel,
      partner,
      stage,
    };
    const built = builtRef.current;
    if (!built) return;
    built.setMood(mood);
    built.setSpeaking(
      speaking || talkingLevel > 0,
      voiceLevel ?? (talkingLevel > 0 ? talkingLevel : undefined)
    );
    built.setPartnerMood(partner?.mood ?? 'neutral');
    built.setPartnerSpeaking(partner?.speaking ?? false, partner?.voiceLevel);
  }, [mood, partner, spec, speaking, stage, talkingLevel, voiceLevel]);

  const startDrag = useCallback(() => {
    dragStartRef.current = rotationRef.current;
  }, []);

  const updateDrag = useCallback((dx: number, dy: number) => {
    rotationRef.current = {
      y: dragStartRef.current.y + dx * 0.009,
      x: Math.max(-0.3, Math.min(0.3, dragStartRef.current.x + dy * 0.006)),
    };
  }, []);

  const placeholders = fullBleed ? (
    <View style={[StyleSheet.absoluteFill, styles.pairLoadingLayer]}>
      {partner ? (
        <>
          <AvatarPlaceholder size={Math.min(size * 0.42, 220)} style={styles.transparentPlaceholder} />
          <AvatarPlaceholder size={Math.min(size * 0.42, 220)} style={styles.transparentPlaceholder} />
        </>
      ) : (
        <AvatarPlaceholder size={Math.min(size, 280)} style={styles.transparentPlaceholder} />
      )}
    </View>
  ) : (
    <AvatarPlaceholder size={size} />
  );

  return (
    <AvatarGestureSurface
      interactive={interactive}
      fullBleed={fullBleed}
      size={size}
      style={style}
      onLayout={onLayout}
      onDragStart={startDrag}
      onDragMove={updateDrag}
    >
      {isFocused ? <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} /> : null}
      {(!isFocused || loading || showFallback) ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            fullBleed && styles.transparentLoadingLayer,
          ]}
        >
          {placeholders}
        </View>
      ) : null}
    </AvatarGestureSurface>
  );
};

export const Avatar3D = memo(Avatar3DComponent);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  pairLoadingLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  transparentLoadingLayer: {
    backgroundColor: 'transparent',
  },
  transparentPlaceholder: {
    backgroundColor: 'transparent',
  },
});
