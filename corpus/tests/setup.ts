// Delta's rooms and kinds, installed before any suite runs.
//
// The application installs them by importing the host and the packages it draws with; a test that reads this
// deployment's board needs them for the same reason, because the board's projects declare the stack and its cameras. One setup file is what keeps thirty suites from each
// having to say so.

import '@ssccsorg/skene-view-map';
import '@ssccsorg/skene-view-shell';
import '@ssccsorg/skene-view-graph';
import '@ssccsorg/skene-view-media';
import '../src/kletos/register';
