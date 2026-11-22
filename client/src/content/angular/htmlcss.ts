// The Painted Quarter: HTML and CSS, the DOM and events, layout, rendering and accessibility.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const semantic = camp('hc-semantic', 'The Unmarked Doorman', 'HTML semantics, attributes and forms', ['HTML definition, syntax, attributes, DOCTYPE', 'Structural layout', 'HTML forms', 'Text-level semantics', 'Semantics'], 'slime', [
  'Semantic elements: header, nav, main, article, section, aside, footer',
  'DOCTYPE and why it matters (standards mode)',
  'Forms: label for, input types, required/pattern, button type, name attributes',
  'data-* attributes, boolean attributes',
  'Text semantics: strong vs b, em vs i, time, abbr',
], [
  mc('1', 'Why does `<!DOCTYPE html>` matter?', ['It puts the browser in standards mode instead of quirks mode', 'It loads HTML5 features from a server', 'It is required for CSS to load', 'It enables JavaScript'], 'Without it, browsers emulate old layout bugs.'),
  mc('2', 'Which element holds the page\'s unique main content?', ['<main>', '<section>', '<div id="main">', '<article>'], 'One visible <main> per page: assistive tech can jump straight to it.'),
  mc('3', 'Why connect `<label for="email">` to `<input id="email">`?', ['Clicking the label focuses the input, and screen readers announce the label', 'It validates the email', 'It styles the input', 'It is required for submission'], 'Wrapping the input inside the label works too.'),
  mc('4', 'What does a `<button>` inside a form do by default when clicked?', ['Submits the form (type="submit" is the default)', 'Nothing', 'Resets the form', 'Opens a dialog'], 'Write type="button" for buttons that shouldn\'t submit.'),
  mc('5', '`<strong>` vs `<b>`:', ['strong marks importance; b is stylistic bold without extra meaning', 'They are identical', 'b is deprecated', 'strong is only for headings'], 'Semantics help screen readers and search engines; looks belong in CSS.'),
  mc('6', 'How do you attach custom data to an element for scripts?', ['data-* attributes, read via element.dataset', 'Invent any attribute name', 'Hidden <span> elements', 'Comments'], '<li data-user-id="7"> → li.dataset.userId === "7".'),
  mc('7', 'Which input gives mobile users a numeric keypad and basic validation?', ['<input type="number"> (or inputmode="numeric")', '<input type="text">', '<input type="digits">', '<input type="range"> only'], 'Use inputmode="numeric" for things like PIN codes that aren\'t real numbers.'),
  mc('8', 'An `<article>` is for…', ['Self-contained content that makes sense on its own (a post, a card, a comment)', 'Any wrapper div', 'Navigation links', 'The page footer'], 'section groups related content with a heading; article stands alone.'),
]);

const dom = camp('hc-dom', 'The Bubbling Familiar', 'The DOM and events', ['DOM', 'DOM manipulation: selectors, traversing, creating nodes, styles', 'DOM events: add/removeEventListener, bubbling and capturing, preventDefault, stopPropagation'], 'imp', [
  'querySelector/querySelectorAll, closest, children vs childNodes',
  'createElement, append, textContent vs innerHTML (XSS!), classList',
  'Event phases: capture → target → bubble; event delegation',
  'preventDefault vs stopPropagation; passive and once listener options',
], [
  mc('1', 'Why prefer `textContent` over `innerHTML` for user-provided text?', ['innerHTML parses HTML, so user input can inject scripts (XSS)', 'textContent is deprecated', 'innerHTML is slower to read', 'They behave the same'], 'textContent inserts plain text safely.'),
  mc('2', 'Click on a <button> inside a <div>, both with click listeners (default options). Order?', ['button listener, then div listener (bubbling)', 'div first', 'Only the button', 'Random'], 'By default listeners run in the bubble phase, from the target outward. capture: true runs them on the way in.'),
  mc('3', 'Event delegation means…', ['One listener on a parent handles events from many children via event.target/closest', 'Adding a listener to each child', 'Delegating events to a Worker', 'Using stopPropagation everywhere'], 'Great for long or dynamic lists.'),
  mc('4', '`preventDefault()` vs `stopPropagation()`:', ['preventDefault stops the browser\'s default action; stopPropagation stops the event travelling to other elements', 'They are the same', 'stopPropagation cancels form submission', 'preventDefault stops bubbling'], 'A link click: preventDefault stops navigation; the event still bubbles.'),
  mc('5', 'What does `element.closest(".card")` return?', ['The nearest ancestor (or the element itself) matching .card, or null', 'All .card children', 'The next sibling', 'A NodeList'], 'Perfect inside delegated handlers.'),
  mc('6', 'What is the difference between `children` and `childNodes`?', ['children has only elements; childNodes includes text and comment nodes', 'They are identical', 'childNodes has only elements', 'children is a live array of strings'], 'Whitespace between tags shows up as text nodes in childNodes.'),
  mc('7', 'What does `{ passive: true }` on a touchmove listener tell the browser?', ['The handler won\'t call preventDefault, so scrolling needn\'t wait for it', 'Run it only once', 'Run it in capture phase', 'Ignore the event'], 'Passive listeners keep scrolling smooth.'),
  mc('8', 'To remove a listener with removeEventListener you must pass…', ['The same function reference (and same capture flag) used when adding it', 'Any function with the same code', 'Only the event name', 'The element id'], 'Anonymous inline arrows can\'t be removed that way; use an AbortController signal instead.'),
]);

const cascade = camp('hc-cascade', 'The Specific One', 'Selectors, specificity, the cascade and the box model', ['CSS definition, syntax', 'Selectors and combinators', 'Pseudo-classes and pseudo-elements', 'CSS cascade', 'Selector specificity', 'Box model'], 'golem', [
  'Selectors and combinators: descendant, >, +, ~, attribute selectors',
  'Pseudo-classes (:hover, :focus-visible, :nth-child, :has) vs pseudo-elements (::before, ::after)',
  'Cascade order: origin/importance, layers, specificity, source order; inheritance',
  'Specificity as (ids, classes/attributes/pseudo-classes, elements)',
  'Box model: content, padding, border, margin; box-sizing: border-box; margin collapsing',
], [
  mc('1', 'Which selector wins: `#nav a` or `.menu .link a`?', ['#nav a (one id beats any number of classes)', '.menu .link a', 'The last one in the file', 'Neither'], 'Specificity (1,0,1) beats (0,2,1).'),
  mc('2', 'With `box-sizing: border-box`, `width: 200px; padding: 20px; border: 1px` renders…', ['200px wide in total', '242px wide', '240px wide', '202px wide'], 'border-box includes padding and border in the width. content-box (the default) adds them.'),
  mc('3', '`::before` is a…', ['Pseudo-element: generated content before the element\'s content', 'Pseudo-class', 'Sibling selector', 'Media query'], 'It needs content: "" to render.'),
  mc('4', 'What does `.list > li` select?', ['li elements that are direct children of .list', 'Every li inside .list at any depth', 'The li right after .list', 'All siblings of .list'], 'A space would match descendants at any depth.'),
  mc('5', 'Vertical margins of 20px and 30px between two stacked blocks give a gap of…', ['30px (margins collapse to the larger)', '50px', '20px', '10px'], 'Margin collapsing applies to vertical margins in normal block flow, not inside flex or grid.'),
  mc('6', 'Which of these properties is inherited by default?', ['color', 'border', 'margin', 'background'], 'Text properties (color, font, line-height) inherit; box properties do not.'),
  mc('7', 'What does `:has()` enable?', ['Selecting an element based on what it contains, e.g. .card:has(img)', 'Hover effects only', 'Selecting by text content', 'Nothing in modern browsers'], 'The long-awaited "parent selector".'),
  mc('8', 'Why prefer `:focus-visible` over `:focus` for focus rings?', ['It shows the ring for keyboard focus but not for mouse clicks', 'It is faster', ':focus is deprecated', 'It removes outlines entirely'], 'Never remove focus indicators without a visible replacement.'),
]);

const layout = camp('hc-layout', 'The Gridwarden', 'Layout: flexbox, grid, positioning', ['CSS layout', 'Positions', 'Float', 'Flexbox', 'CSS Grid'], 'snake', [
  'display: block / inline / inline-block; normal flow',
  'position: static, relative, absolute, fixed, sticky and containing blocks; z-index and stacking contexts',
  'Flexbox: main vs cross axis, justify-content, align-items, flex-grow/shrink/basis, gap',
  'Grid: grid-template-columns, fr, minmax, auto-fit, areas',
  'Floats (legacy layout, still used for text wrapping)',
], [
  mc('1', 'In a row flex container, which property aligns items vertically?', ['align-items', 'justify-content', 'vertical-align', 'flex-direction'], 'justify-content works along the main axis (horizontal in a row); align-items along the cross axis.'),
  mc('2', '`position: absolute` is positioned relative to…', ['The nearest positioned ancestor (not static), else the initial containing block', 'The viewport always', 'Its previous sibling', 'The body\'s padding'], 'Give the parent position: relative to anchor it.'),
  mc('3', 'What does `grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` do?', ['As many columns of at least 200px as fit, stretching to fill the row', 'Exactly 200 columns', 'A single column', 'Columns of exactly 200px'], 'The classic responsive card grid without media queries.'),
  mc('4', '`position: sticky; top: 0` makes an element…', ['Scroll normally until it reaches the top, then stick within its parent', 'Always fixed to the viewport', 'Absolutely positioned', 'Hidden on scroll'], 'It stops sticking when its containing block scrolls away.'),
  mc('5', '`flex: 1` on every child means…', ['They share the free space equally', 'Each is 1px wide', 'They don\'t grow', 'Only the first grows'], 'flex: 1 = flex-grow 1, flex-shrink 1, flex-basis 0%.'),
  mc('6', 'A higher z-index doesn\'t bring an element above another. Likely cause?', ['They are in different stacking contexts (e.g. a parent with transform or opacity < 1)', 'z-index only works on images', 'z-index max is 10', 'Browsers ignore z-index'], 'z-index only competes within the same stacking context.'),
  mc('7', 'Flexbox or grid for a two-dimensional page layout (rows AND columns)?', ['Grid', 'Flexbox', 'Floats', 'Tables'], 'Flexbox is one-dimensional: great for rows of items, toolbars, centring.'),
  mc('8', 'The modern way to centre a child in both axes:', ['display: grid; place-items: center (or flex with justify-content and align-items center)', 'margin: auto on the parent', 'text-align: center only', 'position: center'], 'Both are one or two lines today.'),
], S);

const responsive = camp('hc-responsive', 'The Many-Sized Mirror', 'Units, responsive design and media queries', ['Dimension units', 'Colors, text and background styling', 'Responsive design, media queries, mobile first', 'Responsive vs adaptive', 'Progressive enhancement and graceful degradation'], 'imp', [
  'Units: px, em, rem, %, vw/vh, dvh, ch; clamp()',
  'Mobile-first media queries (min-width), container queries',
  'Responsive images: srcset/sizes, <picture>, object-fit',
  'The viewport meta tag',
  'Progressive enhancement vs graceful degradation; responsive vs adaptive design',
], [
  mc('1', '`rem` is relative to…', ['The root (html) font size', 'The parent\'s font size', 'The viewport width', 'The element\'s width'], 'em is relative to the element\'s own font size, which compounds when nested.'),
  mc('2', 'What does `font-size: clamp(1rem, 2.5vw, 2rem)` do?', ['Scales with the viewport but never below 1rem or above 2rem', 'Always 2.5vw', 'Picks a random size', 'Only works on headings'], 'Fluid typography without breakpoints.'),
  mc('3', 'Mobile-first CSS means…', ['Base styles for small screens, then min-width media queries add to them for larger screens', 'Only supporting phones', 'Using max-width queries everywhere', 'A separate mobile site'], 'Small screens download and apply the least CSS.'),
  mc('4', 'What do container queries (`@container`) respond to?', ['The size of a containing element, not the viewport', 'The user\'s location', 'The browser vendor', 'Dark mode only'], 'Components adapt to the space they are placed in.'),
  mc('5', 'Why `<meta name="viewport" content="width=device-width, initial-scale=1">`?', ['So mobile browsers use the device width instead of a zoomed-out desktop width', 'To enable JavaScript', 'For SEO only', 'To lock zoom'], 'Without it, media queries don\'t behave as expected on phones.'),
  mc('6', 'What does `srcset` with `sizes` let the browser do?', ['Pick the best image file for the screen size and pixel density', 'Load all images at once', 'Crop images', 'Lazy-load CSS'], 'Add loading="lazy" for images below the fold.'),
  mc('7', 'Progressive enhancement starts from…', ['A basic version that works everywhere, then adds richer features where supported', 'The full experience, then removes features for old browsers', 'A mobile app', 'A blank page'], 'Graceful degradation goes the other way round.'),
  mc('8', 'Why can `100vh` be wrong on mobile?', ['Browser toolbars change the visible height; dvh/svh/lvh units handle it', 'vh is deprecated', 'vh counts the keyboard', 'It is always 0'], 'dvh follows the dynamic viewport as toolbars appear and hide.'),
], S);

const render = camp('hc-render', 'The Reflow Wraith', 'How browsers render', ['How browsers work', 'Render-blocking resources', 'Critical rendering path', 'CSSOM', 'Rendering tree, reflow, repaint', 'Resource hints'], 'golem', [
  'Parse HTML → DOM, CSS → CSSOM, render tree, layout, paint, composite',
  'Render-blocking CSS and parser-blocking scripts; defer vs async',
  'Reflow (layout) vs repaint vs compositing; layout thrashing',
  'Animating transform/opacity for cheap compositing',
  'Resource hints: preload, prefetch, preconnect, dns-prefetch',
], [
  mc('1', '`<script defer>` vs `<script async>`:', ['defer runs after parsing, in order; async runs as soon as it downloads, in any order', 'They are identical', 'async keeps order', 'defer blocks parsing'], 'Module scripts are deferred by default.'),
  mc('2', 'Which CSS change is cheapest to animate?', ['transform and opacity (compositor only)', 'width and height', 'top and left', 'margin'], 'Geometry changes trigger layout and paint; transform and opacity can skip both.'),
  mc('3', 'What is layout thrashing?', ['Alternating DOM writes and layout reads in a loop, forcing many synchronous reflows', 'Too many CSS files', 'A broken grid', 'A memory leak in images'], 'Batch reads, then writes (or use requestAnimationFrame).'),
  mc('4', 'Why is CSS render-blocking?', ['The browser won\'t paint until it knows the styles, to avoid a flash of unstyled content', 'CSS is downloaded last', 'CSS runs JavaScript', 'It isn\'t'], 'Inline critical CSS and load the rest without blocking to speed up first paint.'),
  mc('5', '`<link rel="preconnect" href="https://api.example.com">` does…', ['Sets up DNS, TCP and TLS early so the first request to that origin is faster', 'Downloads the whole API', 'Prefetches the next page', 'Blocks rendering'], 'preload fetches a specific resource needed now; prefetch fetches one likely needed later.'),
  mc('6', 'What is the CSSOM?', ['The browser\'s tree of parsed styles, combined with the DOM to build the render tree', 'A CSS framework', 'A JavaScript library', 'A CSS validator'], 'Elements with display: none are not in the render tree.'),
  mc('7', 'Reflow vs repaint:', ['Reflow recalculates geometry (layout); repaint redraws pixels without changing layout', 'They are the same', 'Repaint is more expensive', 'Reflow only affects images'], 'Changing color repaints; changing width reflows and repaints.'),
  mc('8', 'Which metric measures when the largest content element becomes visible?', ['LCP (Largest Contentful Paint)', 'CLS', 'INP', 'TTFB'], 'CLS = layout shift, INP = interaction responsiveness, TTFB = server response start.'),
], X);

const motion = camp('hc-motion', 'The Painted Automaton', 'Transforms, transitions, animations, preprocessors and methodologies', ['CSS transforms, transitions, animations', 'Fonts and web fonts', 'Preprocessors, SASS, LESS, PostCSS', 'Methodologies: BEM, OOCSS, SMACSS, Atomic CSS', 'Critical CSS, CSS performance'], 'snake', [
  'transition vs @keyframes animation; prefers-reduced-motion',
  'Custom properties (--var) vs Sass variables',
  'Sass: nesting, mixins, @use; PostCSS and autoprefixer; native CSS nesting',
  'BEM naming (block__element--modifier), utility-first CSS',
  'Web fonts: font-display: swap, preloading, layout shift',
], [
  mc('1', 'CSS custom properties (`--brand`) vs Sass variables:', ['Custom properties live at runtime, cascade and can change with JS or media queries; Sass variables are compiled away', 'They are the same', 'Sass variables work at runtime', 'Custom properties need a build step'], 'Theming (dark mode) is a natural fit for custom properties.'),
  mc('2', 'In BEM, `card__title--large` is…', ['Block card, element title, modifier large', 'Three separate blocks', 'A Sass mixin', 'An id selector'], 'BEM keeps specificity flat and names predictable.'),
  mc('3', 'transition vs animation:', ['A transition animates between two states when a property changes; @keyframes animations run on their own with any number of steps', 'They are identical', 'Transitions need JavaScript', 'Animations can\'t loop'], 'Use transitions for hover/state changes, keyframes for loaders and sequences.'),
  mc('4', 'Respecting users who are sensitive to motion:', ['@media (prefers-reduced-motion: reduce) to tone down animations', 'Disable all CSS', 'Use only GIFs', 'Nothing can be done'], 'An accessibility setting every OS exposes.'),
  mc('5', '`font-display: swap` means…', ['Show fallback text immediately, swap to the web font when it loads', 'Hide text until the font loads', 'Never load the font', 'Swap fonts randomly'], 'Avoids invisible text; size-adjusted fallbacks reduce layout shift.'),
  mc('6', 'What does PostCSS with autoprefixer do?', ['Transforms CSS with plugins, e.g. adding vendor prefixes for your target browsers', 'Compiles Sass', 'Minifies JavaScript', 'Runs tests'], 'Browserslist decides which prefixes are needed.'),
  mc('7', 'Utility-first (atomic) CSS like Tailwind:', ['Composes small single-purpose classes in the markup instead of writing component CSS', 'Uses only inline styles', 'Requires BEM', 'Bans custom properties'], 'Trade-off: fast iteration and consistency vs busier markup.'),
  mc('8', 'Native CSS nesting in modern browsers means…', ['You can nest rules (with &) without a preprocessor', 'Sass is now required', 'Selectors can\'t be nested', 'Only in Chrome Canary'], 'Sass still adds mixins, functions and loops.'),
], S);

const a11y = camp('hc-a11y', 'The Unseen Guide', 'Accessibility, web components and internationalisation', ['Accessibility: usability, categories, tools, automated testing, accessibility tree, focus trapping', 'Web Components, Shadow DOM', 'Internationalization', 'Microformats'], 'imp', [
  'Semantic HTML first; ARIA roles/states only when needed (no ARIA is better than bad ARIA)',
  'Keyboard access, focus order, focus trapping in dialogs, skip links',
  'Contrast, alt text, labels; automated tools (axe, Lighthouse) plus manual checks',
  'Web components: custom elements, Shadow DOM, slots, style encapsulation',
  'i18n: Intl APIs, lang attribute, RTL, pluralisation',
], [
  mc('1', 'The first rule of ARIA:', ['Prefer a native element with built-in semantics (a <button>) over adding ARIA to a <div>', 'Add role to every element', 'Use aria-hidden everywhere', 'ARIA replaces HTML'], 'Native elements bring keyboard support and roles for free.'),
  mc('2', 'A clickable `<div onclick>` is inaccessible because…', ['It can\'t be focused or activated by keyboard and has no button role', 'Divs can\'t have listeners', 'It is slower', 'It breaks CSS'], 'A <button> gives focus, Enter/Space activation and the right role.'),
  mc('3', 'Good alt text for a purely decorative image:', ['alt="" (empty) so screen readers skip it', 'alt="image"', 'No alt attribute', 'alt="decorative picture of a lamp"'], 'Informative images describe their purpose; decorative ones get an empty alt.'),
  mc('4', 'In a modal dialog, focus should…', ['Move into the dialog, stay trapped inside while open, and return to the trigger on close', 'Stay on the page behind', 'Go to the browser bar', 'Be removed'], 'The native <dialog> with showModal() helps a lot.'),
  mc('5', 'Shadow DOM gives a web component…', ['Encapsulated DOM and styles that page CSS doesn\'t leak into', 'Server rendering', 'A virtual DOM', 'Global styles'], 'Slots let users project their own content into the component.'),
  mc('6', 'Can automated tools (axe, Lighthouse) find all accessibility problems?', ['No, roughly a third to a half; keyboard and screen reader testing are still needed', 'Yes, all of them', 'Only in Chrome', 'They find none'], 'Tools catch contrast and missing labels well, not logical focus order or meaning.'),
  mc('7', 'Formatting "1 234,50 zł" for Polish users:', ['new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(1234.5)', 'Build the string by hand', 'toFixed(2) + " zł"', 'Use a CSS pseudo-element'], 'Intl handles grouping, decimals and currency placement per locale.'),
  mc('8', 'Why set `<html lang="en">`?', ['Screen readers pick the right pronunciation, and browsers can offer translation', 'For CSS only', 'It sets the server language', 'It is decorative'], 'Mark changes of language inside the page with lang on elements too.'),
], S);

export const htmlCssRegion: Region = {
  id: 'hc-quarter',
  name: 'The Painted Quarter',
  subtitle: 'HTML and CSS',
  stat: 'Markup',
  theme: 14, style: 'castle', scene: 'painted',
  subject: 'HTML, CSS and the browser',
  tagline: 'Faded rose plaster and peeling posters. The houses here reflow themselves whenever you look away.',
  quests: [semantic, dom, cascade, layout, responsive, render, motion, a11y],
  forges: [{
    id: 'hc-forge', name: 'The Painter\'s Anvil', x: 0, y: 0,
    challenges: [
      { id: 'hf-spec', lang: 'js', title: 'Weighing Selectors', prompt: 'Write `specificity(selector)` for simple selectors without :is/:not/:has. Return an array [ids, classes, elements] where classes counts .class, [attr] and :pseudo-class, and elements counts element names and ::pseudo-elements.\n\nspecificity("#nav .item a:hover") → [1, 2, 1]',
        starter: 'function specificity(selector) {\n  \n}\n',
        tests: 'assert(eq(specificity("#nav .item a:hover"), [1, 2, 1]), "#nav .item a:hover");\nassert(eq(specificity("ul li"), [0, 0, 2]), "ul li");\nassert(eq(specificity("a[href]::before"), [0, 1, 2]), "attribute and pseudo-element");\nassert(eq(specificity(".a.b.c"), [0, 3, 0]), "chained classes");\nassert(eq(specificity("*"), [0, 0, 0]), "universal selector counts nothing");',
        hint: 'Count with regexes: /#[\\w-]+/g for ids; /\\.[\\w-]+|\\[[^\\]]+\\]|(?<!:):[\\w-]+/g for classes; then element names and ::pseudo-elements.',
        solution: 'function specificity(selector) {\n  const count = re => (selector.match(re) || []).length;\n  const ids = count(/#[\\w-]+/g);\n  const classes = count(/\\.[\\w-]+/g) + count(/\\[[^\\]]+\\]/g) + count(/(?<!:):(?!:)[\\w-]+/g);\n  const pseudoEls = count(/::[\\w-]+/g);\n  const elements = count(/(^|[\\s>+~])[a-zA-Z][\\w-]*/g) + pseudoEls;\n  return [ids, classes, elements];\n}\n' },
      { id: 'hf-delegate', lang: 'js', title: 'One Ear for Many Doors', prompt: 'Without a real DOM, simulate event delegation. Write `delegate(handlers)` where handlers maps a CSS class to a function. It returns `onClick(path)` where `path` is the list of class names from the clicked element up to the root, e.g. ["icon", "btn-delete", "row", "list"]. Call the handler for the FIRST class in the path that has one (closest ancestor wins) and return its result; return null if none matches.',
        starter: 'function delegate(handlers) {\n  \n}\n',
        tests: 'const onClick = delegate({ "btn-delete": () => "delete", row: () => "select" });\nassert(onClick(["icon", "btn-delete", "row", "list"]) === "delete", "closest handler wins");\nassert(onClick(["cell", "row", "list"]) === "select", "bubbles up to row");\nassert(onClick(["list"]) === null, "no handler");',
        hint: 'Loop over the path; the first class with handlers[cls] wins.',
        solution: 'function delegate(handlers) {\n  return path => {\n    for (const cls of path) if (handlers[cls]) return handlers[cls]();\n    return null;\n  };\n}\n' },
      { id: 'hf-clamp', lang: 'js', title: 'The Fluid Measure', prompt: 'Write `fluid(minPx, maxPx, vw, viewportPx)` returning the computed px value of `clamp(minPx, vw * viewportPx / 100, maxPx)`, i.e. what `clamp(min, Xvw, max)` resolves to for a given viewport width.\n\nfluid(16, 32, 2.5, 800) → 20',
        starter: 'function fluid(minPx, maxPx, vw, viewportPx) {\n  \n}\n',
        tests: 'assert(fluid(16, 32, 2.5, 800) === 20, "middle");\nassert(fluid(16, 32, 2.5, 320) === 16, "clamped to min");\nassert(fluid(16, 32, 2.5, 2000) === 32, "clamped to max");',
        hint: 'Math.min(maxPx, Math.max(minPx, vw * viewportPx / 100))',
        solution: 'function fluid(minPx, maxPx, vw, viewportPx) {\n  return Math.min(maxPx, Math.max(minPx, (vw * viewportPx) / 100));\n}\n' },
    ],
  }],
  bosses: [boss('hc-boss', 'The Painter of Reflows', 'Who Moves Every Wall', 'ng-painter',
    'In the square stands a giant made of scaffolding and wet paint. Every step it takes shifts the whole quarter one pixel to the left.',
    ['hc-semantic', 'hc-dom', 'hc-cascade', 'hc-layout', 'hc-responsive', 'hc-render', 'hc-motion', 'hc-a11y'], [
      hard('h1', 'What colour is the link?', ['red', 'blue', 'green', 'black'], 'Specificity: #main a (1,0,1) beats .nav a (0,1,1) and a (0,0,1), regardless of source order.', '#main a { color: red; }\n.nav a { color: blue; }\na { color: green; }\n/* <div id="main"><nav class="nav"><a>Link</a></nav></div> */', S),
      hard('h2', 'How wide is the box?', ['250px', '200px', '270px', '230px'], 'content-box (the default): 200 width + 2×20 padding + 2×5 border = 250px.', '.box { width: 200px; padding: 20px; border: 5px solid; }', S),
      hard('h3', 'Clicking the inner span logs…', ['"outer-capture" "inner" "outer-bubble"', '"inner" "outer-capture" "outer-bubble"', '"outer-bubble" "inner"', '"inner" only'], 'Capture listeners run on the way down, then the target, then bubble listeners on the way up.', 'outer.addEventListener("click", () => log("outer-capture"), true);\nouter.addEventListener("click", () => log("outer-bubble"));\ninner.addEventListener("click", () => log("inner"));', S),
      hard('h4', 'This loop is slow. Why?', ['It reads offsetHeight after every write, forcing a reflow each iteration (layout thrashing)', 'forEach is slow', 'style.height is read-only', 'It runs on the GPU'], 'Read all values first, then write them.', 'boxes.forEach(b => {\n  b.style.height = b.offsetHeight + 10 + "px";\n});', X),
      hard('h5', 'Which pairs will NOT collapse their vertical margins?', ['Children of a flex or grid container', 'Two stacked paragraphs in a normal block', 'A parent and its first child with no padding or border between them', 'Adjacent block siblings'], 'Margin collapsing only happens in normal block flow.', undefined, X),
      hard('h6', 'An element has `z-index: 9999` but stays under a sibling with `z-index: 1`. Its parent has `transform: translateZ(0)`. Why?', ['The parent\'s transform creates a stacking context; the child can only stack inside it', 'z-index max is 999', 'transform disables z-index', 'Siblings always win'], 'Compare the stacking contexts, not the raw numbers.', undefined, X),
      hard('h7', 'A screen reader announces a custom div-based checkbox as just "group". What is missing?', ['role="checkbox", aria-checked state, tabindex and keyboard handling (or just use <input type="checkbox">)', 'A CSS class', 'alt text', 'A data attribute'], 'Native controls give you all of that for free.', undefined, S),
      order('h8', 'Order the critical rendering path.', ['Parse HTML into the DOM', 'Parse CSS into the CSSOM', 'Combine them into the render tree', 'Layout: compute geometry', 'Paint: fill in pixels', 'Composite layers to the screen'], 'DOM and CSSOM → render tree → layout → paint → composite.', S),
    ], 240, 33)],
};
