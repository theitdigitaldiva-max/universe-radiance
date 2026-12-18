do $$
begin
  if not exists (
    select 1 from public.products
    where id = '8af46f6b-a3d7-4cbc-af07-031046d682d0'
  ) then
    raise exception 'Wrong Supabase project: Universe Radiance product not found';
  end if;
end $$;

begin;

-- The listing cards were showing the full Description and Symbolism paragraphs,
-- both clamped with an ellipsis, so the message was always cut off. This column
-- holds a short affirmation instead: the card prints it in full, the product
-- page keeps its long description untouched. An empty value shows no line.
alter table public.products
  add column if not exists affirmation text not null default '';

update public.products set affirmation = 'I welcome the unknown with courage and trust life to bring beautiful discoveries.' where slug = 'born-to-explore';
update public.products set affirmation = 'I welcome each new chapter with an open heart and the courage to live fully.' where slug = 'daring-to-live-fully';
update public.products set affirmation = 'I trust my decisions, find clarity in uncertain moments, and welcome abundance.' where slug = 'a-life-of-clarity-growth-and-abundance';
update public.products set affirmation = 'I welcome life with curiosity and courage, and follow whatever inspires me.' where slug = 'courage-to-explore-freedom-to-grow';
update public.products set affirmation = 'I let myself grow, meet uncertainty with clarity, and trust every season''s lesson.' where slug = 'grow-through-every-season';
update public.products set affirmation = 'I speak my truth with confidence and move forward with clarity and purpose.' where slug = 'a-journey-of-truth-wisdom-and-self-expression';
update public.products set affirmation = 'I recognize my worth and move forward with grace, joy, and confidence.' where slug = 'a-journey-of-love-grace-and-emotional-renewal';
update public.products set affirmation = 'I embrace myself with kindness and find beauty in who I am becoming.' where slug = 'a-journey-of-tender-love-self-worth-and-inner-harmony';
update public.products set affirmation = 'I honor my healing, forgive what I cannot change, and welcome genuine love.' where slug = 'a-journey-of-healing-self-worth-and-heartfelt-love';
update public.products set affirmation = 'I welcome love with an open heart, abundance with gratitude, and growth with confidence.' where slug = 'a-journey-of-love-prosperity-and-spiritual-growth';
update public.products set affirmation = 'I attract prosperity and move forward with confidence, wisdom, and gratitude.' where slug = 'a-journey-of-prosperity-and-new-beginnings';
update public.products set affirmation = 'I am worthy of genuine love, inner peace, and beautiful connections.' where slug = 'a-journey-of-love-self-worth-and-emotional-healing';
update public.products set affirmation = 'I trust my wisdom, welcome clarity in every decision, and keep growing.' where slug = 'a-journey-of-wisdom-clarity-and-self-discovery';
update public.products set affirmation = 'I trust my inner strength, face challenges with courage, and stay grounded.' where slug = 'a-journey-of-courage-wisdom-and-inner-strength';
update public.products set affirmation = 'I welcome abundance with gratitude and move toward my goals with clarity.' where slug = 'a-journey-of-clarity-wisdom-and-prosperity';
update public.products set affirmation = 'I love myself with patience and release what no longer serves my heart.' where slug = 'a-journey-of-self-love-emotional-healing-and-compassion';
update public.products set affirmation = 'I nurture kindness within myself and let peace and abundance find their way to me.' where slug = 'a-journey-of-love-compassion-and-abundance';
update public.products set affirmation = 'I embrace my natural beauty and carry myself with grace and wisdom.' where slug = 'a-journey-of-elegance-grace-and-inner-wisdom';
update public.products set affirmation = 'I welcome new beginnings, stay grounded through change, and open myself to abundance.' where slug = 'a-journey-of-growth-abundance-and-renewal';
update public.products set affirmation = 'I welcome love, embrace wisdom, and trust the beauty of my journey.' where slug = 'a-journey-of-love-wisdom-and-harmony';

commit;
