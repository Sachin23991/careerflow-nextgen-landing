import { useEffect, useRef, useState, useCallback } from 'react';

// Apple-style animation configuration
export interface AppleScrollAnimationOptions {
  threshold?: number | number[];
  rootMargin?: string;
  triggerOnce?: boolean;
  delay?: number;
  stagger?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'fade' | 'scale' | 'none';
  distance?: number;
  duration?: number;
  easing?: string;
  onEnter?: () => void;
  onExit?: () => void;
}

export interface AppleScrollAnimationReturn {
  ref: React.RefObject<HTMLDivElement>;
  isVisible: boolean;
  progress: number;
  direction: 'enter' | 'exit' | 'idle';
  style: React.CSSProperties;
}

// Reduced motion detection
const prefersReducedMotion = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// Apple-style easing functions
const easings = {
  'apple-ease': 'cubic-bezier(0.4, 0, 0.2, 1)',
  'apple-ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
  'apple-ease-in': 'cubic-bezier(0.4, 0, 1, 1)',
  'apple-spring': 'cubic-bezier(0.16, 1, 0.3, 1)',
  'apple-bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  'linear': 'linear',
};

export function useAppleScrollAnimation(
  options: AppleScrollAnimationOptions = {}
): AppleScrollAnimationReturn {
  const {
    threshold = 0.1,
    rootMargin = '0px',
    triggerOnce = true,
    delay = 0,
    direction = 'up',
    distance = 40,
    duration = 700,
    easing = 'apple-spring',
    onEnter,
    onExit,
  } = options;

  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [animDirection, setAnimDirection] = useState<'enter' | 'exit' | 'idle'>('idle');
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementRef = useRef<HTMLElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // Generate transform style based on direction and progress
  const getTransformStyle = useCallback((p: number, dir: string): React.CSSProperties => {
    const reducedMotion = prefersReducedMotion();
    if (reducedMotion) {
      return { opacity: p, transform: 'none' };
    }

    const easedProgress = p; // We'll apply easing via CSS transition
    const translateDistance = distance * (1 - easedProgress);

    switch (dir) {
      case 'up':
        return {
          opacity: easedProgress,
          transform: `translateY(${translateDistance}px)`,
        };
      case 'down':
        return {
          opacity: easedProgress,
          transform: `translateY(${-translateDistance}px)`,
        };
      case 'left':
        return {
          opacity: easedProgress,
          transform: `translateX(${translateDistance}px)`,
        };
      case 'right':
        return {
          opacity: easedProgress,
          transform: `translateX(${-translateDistance}px)`,
        };
      case 'fade':
        return {
          opacity: easedProgress,
          transform: 'none',
        };
      case 'scale':
        return {
          opacity: easedProgress,
          transform: `scale(${0.9 + 0.1 * easedProgress})`,
        };
      default:
        return { opacity: easedProgress, transform: 'none' };
    }
  }, [distance]);

  const style = getTransformStyle(progress, direction);

  // Add transition properties
  const styleWithTransition: React.CSSProperties = {
    ...style,
    transition: `opacity ${duration}ms ${easings[easing as keyof typeof easings] || easings['apple-spring']}, transform ${duration}ms ${easings[easing as keyof typeof easings] || easings['apple-spring']}`,
    transitionDelay: `${delay}ms`,
    willChange: 'opacity, transform',
  };

  // Handle intersection
  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setAnimDirection('enter');
          setIsVisible(true);
          
          // Animate progress from 0 to 1
          const animateProgress = (timestamp: number) => {
            if (!startTimeRef.current) startTimeRef.current = timestamp;
            const elapsed = timestamp - startTimeRef.current;
            const p = Math.min(elapsed / duration, 1);
            setProgress(p);
            
            if (p < 1) {
              animationFrameRef.current = requestAnimationFrame(animateProgress);
            } else {
              startTimeRef.current = null;
              onEnter?.();
            }
          };
          
          animationFrameRef.current = requestAnimationFrame(animateProgress);
          
          if (triggerOnce && observerRef.current && elementRef.current) {
            observerRef.current.unobserve(elementRef.current);
          }
        } else if (!triggerOnce) {
          setAnimDirection('exit');
          setIsVisible(false);
          setProgress(0);
          startTimeRef.current = null;
          onExit?.();
        }
      });
    },
    [triggerOnce, duration, onEnter, onExit]
  );

  // Setup observer
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    elementRef.current = element;

    // Check for reduced motion
    const reducedMotion = prefersReducedMotion();
    if (reducedMotion) {
      setIsVisible(true);
      setProgress(1);
      return;
    }

    // Initial state
    setProgress(0);
    setIsVisible(false);

    observerRef.current = new IntersectionObserver(handleIntersect, {
      threshold,
      rootMargin,
    });

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [threshold, rootMargin, handleIntersect]);

  return {
    ref,
    isVisible,
    progress,
    direction: animDirection,
    style: styleWithTransition,
  };
}

// Hook for staggered children animations
export function useStaggeredAnimation(
  itemCount: number,
  options: AppleScrollAnimationOptions = {}
) {
  const { stagger = 100, ...restOptions } = options;
  const parentRef = useRef<HTMLDivElement>(null);
  const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const element = parentRef.current;
    if (!element) return;

    const reducedMotion = prefersReducedMotion();
    if (reducedMotion) {
      setVisibleItems(new Set(Array.from({ length: itemCount }, (_, i) => i)));
      return;
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Stagger the reveal of children
            Array.from({ length: itemCount }, (_, i) => i).forEach((index) => {
              setTimeout(() => {
                setVisibleItems((prev) => new Set([...prev, index]));
              }, index * stagger);
            });
            
            if (restOptions.triggerOnce !== false && observerRef.current) {
              observerRef.current.unobserve(element);
            }
          }
        });
      },
      { threshold: restOptions.threshold || 0.1, rootMargin: restOptions.rootMargin || '0px' }
    );

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [itemCount, stagger, restOptions.threshold, restOptions.rootMargin, restOptions.triggerOnce]);

  return {
    ref: parentRef,
    visibleItems,
    isItemVisible: (index: number) => visibleItems.has(index),
  };
}

// Hook for parallax scrolling effect
export function useParallax(speed: number = 0.5, options: { direction?: 'vertical' | 'horizontal' } = {}) {
  const { direction = 'vertical' } = options;
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('');

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const reducedMotion = prefersReducedMotion();
    if (reducedMotion) return;

    const handleScroll = () => {
      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      // Calculate how far the element is from center of viewport
      const elementCenter = rect.top + rect.height / 2;
      const viewportCenter = viewportHeight / 2;
      const distanceFromCenter = elementCenter - viewportCenter;
      
      // Only apply parallax when element is near viewport
      if (Math.abs(distanceFromCenter) < viewportHeight + rect.height) {
        const offset = distanceFromCenter * speed;
        if (direction === 'vertical') {
          setTransform(`translateY(${offset}px)`);
        } else {
          setTransform(`translateX(${offset}px)`);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial calculation

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [speed, direction]);

  return { ref, style: { transform, willChange: 'transform' } };
}

// Hook for scroll progress (0 to 1) through an element
export function useScrollProgress(options: { offset?: number[] } = {}) {
  const { offset = [0, 1] } = options;
  const ref = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const reducedMotion = prefersReducedMotion();
    if (reducedMotion) return;

    const handleScroll = () => {
      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      const elementTop = rect.top;
      const elementBottom = rect.bottom;
      
      // Calculate progress based on element position in viewport
      const startOffset = viewportHeight * offset[0];
      const endOffset = viewportHeight * offset[1];
      
      let p = 0;
      if (elementBottom > startOffset && elementTop < endOffset) {
        const visibleTop = Math.max(elementTop, startOffset);
        const visibleBottom = Math.min(elementBottom, endOffset);
        const visibleHeight = visibleBottom - visibleTop;
        p = visibleHeight / (endOffset - startOffset);
      } else if (elementTop <= startOffset) {
        p = 1;
      }
      
      setProgress(Math.max(0, Math.min(1, p)));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [offset]);

  return { ref, progress };
}

// Apple-style reveal animation component wrapper
export interface RevealProps {
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right' | 'fade' | 'scale';
  delay?: number;
  duration?: number;
  distance?: number;
  triggerOnce?: boolean;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function Reveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 700,
  distance = 40,
  triggerOnce = true,
  threshold = 0.1,
  className = '',
  style = {},
}: RevealProps) {
  const { ref, isVisible, progress, style: animationStyle } = useAppleScrollAnimation({
    direction,
    delay,
    duration,
    distance,
    triggerOnce,
    threshold,
  });

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        ...animationStyle,
        opacity: isVisible ? progress : 0,
      }}
    >
      {children}
    </div>
  );
}

// Staggered reveal for lists
export interface StaggeredRevealProps {
  children: React.ReactNode[];
  stagger?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'fade' | 'scale';
  delay?: number;
  duration?: number;
  distance?: number;
  triggerOnce?: boolean;
  threshold?: number;
  className?: string;
  itemClassName?: string;
}

export function StaggeredReveal({
  children,
  stagger = 100,
  direction = 'up',
  delay = 0,
  duration = 600,
  distance = 30,
  triggerOnce = true,
  threshold = 0.1,
  className = '',
  itemClassName = '',
}: StaggeredRevealProps) {
  const { ref } = useStaggeredAnimation(children.length, {
    stagger,
    triggerOnce,
    threshold,
  });

  return (
    <div ref={ref} className={className}>
      {children.map((child, index) => (
        <Reveal
          key={index}
          direction={direction}
          delay={delay + index * stagger}
          duration={duration}
          distance={distance}
          triggerOnce={triggerOnce}
          threshold={threshold}
          className={itemClassName}
        >
          {child}
        </Reveal>
      ))}
    </div>
  );
}
