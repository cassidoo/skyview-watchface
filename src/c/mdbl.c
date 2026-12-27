#include <pebble.h>

int main(void) {
  Window *w = window_create();
  window_stack_push(w, true);

  // The time and rotated label glyphs share the XS heap with the watchface.
  ModdableCreationRecord creation = {
    .recordSize = sizeof(ModdableCreationRecord),
    .stack = 6 * 1024,
    .slot = 32 * 1024,
    .chunk = 24 * 1024,
  };
  moddable_createMachine(&creation);

  window_destroy(w);
}
