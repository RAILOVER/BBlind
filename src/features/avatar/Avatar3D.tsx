import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { AppState, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { buildAvatarScene } from './scene';
import type { AvatarMood, AvatarSpec } from './types';
import { AvatarThumb } from './AvatarThumb';

type GLContext = Parameters<
  NonNullable<React.ComponentProps<typeof GLView>['onContextCreate']>
>[0];

interface Avatar3DProps {
  spec: AvatarSpec;
  mood?: AvatarMood;
  talkingLevel?: number;
  size: number;
  interactive?: boolean;
}

interface AvatarGestureSurfaceProps {
  children: React.ReactNode;
  interactive: boolean;
  size: number;
  onDragStart: () => void;
  onDragMove: (dx: number, dy: number) => void;
}

const fallbackColors: Record<AvatarSpec['topColor'], string> = {
  white: '#EDE9E5',
  cream: '#D9CBB5',
  black: '#28252B',
  navy: '#344B69',
  sage: '#8BA78B',
  sky: '#75A9D1',
  coral: '#E77673',
  magenta: '#D94D91',
  lilac: '#8C6CB8',
  mustard: '#D0A343',
};

const AvatarGestureSurface = memo(function AvatarGestureSurface({
  children,
  interactive,
  size,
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
        style={[styles.container, { width: size, height: size }]}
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
  size,
  interactive = false,
}: Avatar3DProps) => {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const glRef = useRef<GLContext | null>(null);
  const builtRef = useRef<ReturnType<typeof buildAvatarScene> | null>(null);
  const frameRef = useRef<number | null>(null);
  const mountedRef = useRef(false);
  const canRenderRef = useRef(false);
  const sizeRef = useRef(size);
  const moodRef = useRef(mood);
  const talkingRef = useRef(talkingLevel);
  const specRef = useRef(spec);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: 0, y: 0 });
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(
    AppState.currentState === null || AppState.currentState === 'active'
  );
  const [showFallback, setShowFallback] = useState(false);
  const specKey = JSON.stringify(spec);

  useEffect(() => {
    sizeRef.current = size;
    moodRef.current = mood;
    talkingRef.current = talkingLevel;
    specRef.current = spec;
    builtRef.current?.setMood(mood);
    builtRef.current?.setTalking(talkingLevel);
  }, [mood, size, spec, talkingLevel]);

  const installScene = useCallback(() => {
    const renderer = rendererRef.current;
    const gl = glRef.current;
    if (!renderer || !gl) return false;

    const previous = builtRef.current;
    const next = buildAvatarScene(specRef.current);
    const width = gl.drawingBufferWidth || sizeRef.current;
    const height = gl.drawingBufferHeight || sizeRef.current;
    next.camera.aspect = width / height;
    next.camera.updateProjectionMatrix();
    next.setMood(moodRef.current);
    next.setTalking(talkingRef.current);
    builtRef.current = next;
    previous?.dispose();
    return true;
  }, []);

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  const releaseGL = useCallback(() => {
    stopLoop();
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

  const onContextCreate = useCallback(
    (gl: GLContext) => {
      glRef.current = gl;
      try {
        const width = gl.drawingBufferWidth || sizeRef.current;
        const height = gl.drawingBufferHeight || sizeRef.current;
        const canvasShim = {
          width,
          height,
          clientWidth: sizeRef.current,
          clientHeight: sizeRef.current,
          style: { width: `${sizeRef.current}px`, height: `${sizeRef.current}px` },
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
        renderer.toneMappingExposure = 1.08;
        renderer.setClearColor(0x000000, 0);
        rendererRef.current = renderer;
        if (!installScene()) throw new Error('Unable to build avatar scene');
        setShowFallback(false);
        startLoop();
      } catch {
        builtRef.current?.dispose();
        builtRef.current = null;
        rendererRef.current?.dispose();
        rendererRef.current = null;
        setShowFallback(true);
      }
    },
    [installScene, startLoop]
  );

  useEffect(() => {
    installScene();
  }, [installScene, specKey]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const gl = glRef.current;
    if (!renderer || !gl) return;
    const width = gl.drawingBufferWidth || size;
    const height = gl.drawingBufferHeight || size;
    renderer.setSize(width, height, false);
    const built = builtRef.current;
    if (built) {
      built.camera.aspect = width / height;
      built.camera.updateProjectionMatrix();
    }
  }, [size]);

  useEffect(() => {
    mountedRef.current = true;
    startLoop();
    return () => {
      mountedRef.current = false;
      releaseGL();
    };
  }, [releaseGL, startLoop]);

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

  const startDrag = useCallback(() => {
    dragStartRef.current = rotationRef.current;
  }, []);

  const updateDrag = useCallback((dx: number, dy: number) => {
    rotationRef.current = {
      y: dragStartRef.current.y + dx * 0.009,
      x: Math.max(
      -0.3,
        Math.min(0.3, dragStartRef.current.x + dy * 0.006)
      ),
    };
  }, []);

  return (
    <AvatarGestureSurface
      interactive={interactive}
      size={size}
      onDragStart={startDrag}
      onDragMove={updateDrag}
    >
      {isFocused ? (
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
      ) : (
        <View style={styles.staticPlaceholder}>
          <AvatarThumb spec={spec} size={size} />
        </View>
      )}
      {isFocused && showFallback ? (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: fallbackColors[spec.topColor],
            },
          ]}
        >
          <Text style={[styles.fallbackInitials, { fontSize: size * 0.3 }]}>BB</Text>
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
  fallback: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  fallbackInitials: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1,
  },
  staticPlaceholder: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
