/* Built without C++ exceptions: the core only uses try/catch to recover from
 * std::bad_alloc, which cannot happen here (an allocation failure aborts). */
#define try if (true)
#define catch(x) else
