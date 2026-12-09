<script lang="ts">
  // Today's session, part 1: a three-question warm-up. Cards and the quiz follow on their own screens,
  // which carry session=1 in the address so each one points to the next.
  import { app, facts, today } from '../lib/store.svelte';
  import { quizzable } from '../lib/quiz';
  import { capOf, studyPath, nextStep } from '../lib/path';
  import QuickCheck from '../lib/QuickCheck.svelte';

  const p = app.profile!;
  const cap = capOf(p);
  const step = nextStep(studyPath(p.branch, facts().filter((f) => quizzable(f, today())), cap, app.progress));
  const toCards = () => (location.hash = '#/cards?session=1');
</script>

<h1>Today's session</h1>
<p class="label">Warm-up, then your cards, then a short quiz.</p>
<QuickCheck {cap} focus={step?.facts ?? []} ondone={toCards} />
<div class="row"><button class="btn link" onclick={toCards}>Skip the warm-up</button></div>
