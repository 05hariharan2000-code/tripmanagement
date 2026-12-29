--
-- PostgreSQL database dump
--

\restrict W3ibQ5YNyReDnagQhTh3e1yrmnICCoV65DamVwlcCLNjlejEqK0RggzS9XZR07t

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: route_distances; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.route_distances VALUES (1, 'chennai', 'coimbatore', 500);
INSERT INTO public.route_distances VALUES (2, 'chennai', 'bangalore', 350);
INSERT INTO public.route_distances VALUES (3, 'coimbatore', 'bangalore', 365);
INSERT INTO public.route_distances VALUES (4, 'madurai', 'coimbatore', 215);
INSERT INTO public.route_distances VALUES (5, 'erode', 'salem', 65);
INSERT INTO public.route_distances VALUES (6, 'chennai', 'tirupur', 450);


--
-- Name: route_distances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.route_distances_id_seq', 6, true);


--
-- PostgreSQL database dump complete
--

\unrestrict W3ibQ5YNyReDnagQhTh3e1yrmnICCoV65DamVwlcCLNjlejEqK0RggzS9XZR07t

