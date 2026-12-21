import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SfButton, SfInput, SfRating, SfChip, SfSelect, SfCheckbox, SfLink,
  SfIconSearch, SfIconArrowBack, SfIconChevronRight, SfIconTune, SfIconClose,
  SfIconCompareArrows, SfIconCheck, SfIconPackage } from '@storefront-ui/react';

const h = React.createElement;
const render = (Component, props, child) => renderToStaticMarkup(h(Component, props, child));
const icons = {
  search: SfIconSearch, back: SfIconArrowBack, next: SfIconChevronRight,
  filter: SfIconTune, close: SfIconClose, compare: SfIconCompareArrows,
  check: SfIconCheck, package: SfIconPackage
};
const icon = (name, size = 'sm') => icons[name] ? h(icons[name], { size, 'aria-hidden': true }) : undefined;

export const storefront = {
  button(text, props = {}) {
    const { prefix, suffix, ...rest } = props;
    return render(SfButton, {...rest, slotPrefix: icon(prefix), slotSuffix: icon(suffix)}, text);
  },
  chip(text, props) {
    return render(SfChip, {...props, size: 'sm'}, text);
  },
  input(props) {
    const { prefix, ...rest } = props;
    return render(SfInput, {...rest, size:'lg', slotPrefix: icon(prefix,'base')});
  },
  rating(value) {
    return render(SfRating, {value, max:5, size:'sm', halfIncrement:true, 'aria-label': value+' / 5'});
  },
  select(props, options) {
    return render(SfSelect, {...props}, options.map(([value, label]) => h('option', {key:value, value}, label)));
  },
  checkbox(props) {
    return render(SfCheckbox, {...props});
  },
  link(text, props) {
    return render(SfLink, {...props, className: 'sf-link', variant: 'primary'}, text);
  }
};

if (typeof window !== 'undefined') window.storefront = storefront;
