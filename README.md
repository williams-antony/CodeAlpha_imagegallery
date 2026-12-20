# Image Gallery

A responsive image gallery built with plain HTML, CSS and JavaScript. Browse photos by category, open any photo in a full-screen lightbox, and watch a slideshow. No frameworks, no build step, and no internet connection needed: the photos are embedded in the page.

Built as **Task 2: Image Gallery** for the CodeAlpha Web Development internship.

**Live demo:** _add your GitHub Pages or Netlify link here_

## Features

- **Responsive masonry grid** that adapts to each photo's shape (4 columns on desktop, 2 on phones)
- **Category filters** (Animals, Food, Nature, Music) with photo counts and a smooth animation when switching
- **Lightbox viewer** with next/previous buttons, a thumbnail strip, a photo counter and a zoom-from-thumbnail opening effect
- **Slideshow mode** with a progress bar
- **Hover effects and transitions** on photos, filter chips and buttons
- **Keyboard support:** `←` `→` to browse, `Space` to play or pause the slideshow, `Esc` to close
- **Touch support:** swipe left or right in the lightbox
- **Accessible:** visible focus styles, labelled buttons, focus kept inside the lightbox and reduced-motion support

## Project structure

```
.
├── index.html   # Page structure and the embedded photo data
├── style.css    # Layout, colours, hover effects, lightbox and responsive rules
└── script.js    # Masonry layout, filtering, lightbox and slideshow logic
```

## How to run

1. Download or clone this repository.
2. Open `index.html` in any modern browser.

That's it. There is nothing to install.

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
# then open index.html in your browser
```

## How it works

- **Layout:** the grid uses small fixed-height rows. JavaScript calculates how many rows each photo spans from its aspect ratio, which gives a masonry look with plain CSS Grid.
- **Filtering:** when you pick a category, the other photos fade out and the remaining ones glide to their new positions (a FLIP animation using the Web Animations API).
- **Lightbox:** the photo grows out of its thumbnail, slides between photos and shrinks back to its thumbnail when closed.
- **Images:** each photo is stored in `index.html` as a base64 data URI, with a small version for the grid and a larger one for the lightbox.

## Adding or changing photos

The photo list lives in `index.html` inside `window.PHOTOS`. Each entry looks like this:

```js
{
  id: "tiger",              // unique name
  title: "Tiger at Rest",   // shown on hover and in the lightbox
  cat: "Animals",           // Animals, Food, Nature or Music
  alt: "A tiger resting on a mossy stone ledge",
  w: 736, h: 1144,          // image width and height in pixels
  thumb: "data:image/jpeg;base64,...",
  full: "data:image/jpeg;base64,..."
}
```

To use normal image files instead of base64, put your images in an `images/` folder and set `thumb` and `full` to paths such as `"images/tiger.jpg"`. To add a new category, add its name to the `CATEGORIES` list at the top of `script.js` and give it a colour in `style.css` (the `--c-...` variables and the `[data-cat="..."]` rules).

## Tech used

- HTML5
- CSS3 (Grid, Flexbox, custom properties, transitions)
- Vanilla JavaScript (ES6+, Web Animations API)

## Browser support

Works in current versions of Chrome, Edge, Firefox and Safari.

## License

Free to use for learning and personal projects.
