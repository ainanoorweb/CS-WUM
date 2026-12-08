import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { EASE, DUR } from './motion.js';

gsap.registerPlugin(ScrollTrigger, Flip, MotionPathPlugin);
gsap.defaults({ ease: EASE.enter, duration: DUR.m });
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, Flip, MotionPathPlugin };
