--
-- PostgreSQL database dump
--

\restrict b2Vsd68GmBedC9OkMsk04fe0XCThbenFF86oveB2f8YCDLCab9xNuLR52IMbRFV

-- Dumped from database version 17.10
-- Dumped by pg_dump version 17.10

-- Started on 2026-12-06 14:00:32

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 218 (class 1259 OID 16389)
-- Name: app_user; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.app_user (
    user_id integer NOT NULL,
    first_name character varying(50) NOT NULL,
    last_name character varying(50) NOT NULL,
    email character varying(100) NOT NULL,
    phone_number character varying(15) NOT NULL,
    password character varying(255) NOT NULL,
    role character varying(20) DEFAULT 'Student'::character varying NOT NULL,
    registration_date date DEFAULT CURRENT_DATE NOT NULL,
    status character varying(20) DEFAULT 'Active'::character varying NOT NULL,
    profile_image_url character varying(500),
    CONSTRAINT chk_user_role CHECK (((role)::text = ANY ((ARRAY['Student'::character varying, 'Staff'::character varying, 'Admin'::character varying])::text[]))),
    CONSTRAINT chk_user_status CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying, 'Suspended'::character varying])::text[])))
);


ALTER TABLE public.app_user OWNER TO postgres;

--
-- TOC entry 217 (class 1259 OID 16388)
-- Name: app_user_user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.app_user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.app_user_user_id_seq OWNER TO postgres;

--
-- TOC entry 4976 (class 0 OID 0)
-- Dependencies: 217
-- Name: app_user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.app_user_user_id_seq OWNED BY public.app_user.user_id;


--
-- TOC entry 220 (class 1259 OID 16405)
-- Name: category; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.category (
    category_id integer NOT NULL,
    category_name character varying(50) NOT NULL,
    description character varying(255)
);


ALTER TABLE public.category OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16404)
-- Name: category_category_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.category_category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.category_category_id_seq OWNER TO postgres;

--
-- TOC entry 4977 (class 0 OID 0)
-- Dependencies: 219
-- Name: category_category_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.category_category_id_seq OWNED BY public.category.category_id;


--
-- TOC entry 226 (class 1259 OID 16458)
-- Name: claim; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.claim (
    claim_id integer NOT NULL,
    claim_date date DEFAULT CURRENT_DATE NOT NULL,
    proof_description character varying(500) NOT NULL,
    status character varying(50) DEFAULT 'Pending'::character varying NOT NULL,
    user_id integer NOT NULL,
    found_item_id integer NOT NULL,
    claimant_name character varying(150),
    claimant_email character varying(150),
    claimant_phone character varying(30),
    finder_confirmed boolean DEFAULT false NOT NULL,
    claimant_confirmed boolean DEFAULT false NOT NULL,
    finder_confirmed_at timestamp without time zone,
    claimant_confirmed_at timestamp without time zone,
    CONSTRAINT claim_status_check CHECK (((status)::text = ANY ((ARRAY['Pending'::character varying, 'Approved'::character varying, 'Rejected'::character varying, 'Awaiting Claimant Confirmation'::character varying, 'Returned'::character varying])::text[])))
);


ALTER TABLE public.claim OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 16457)
-- Name: claim_claim_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.claim_claim_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.claim_claim_id_seq OWNER TO postgres;

--
-- TOC entry 4978 (class 0 OID 0)
-- Dependencies: 225
-- Name: claim_claim_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.claim_claim_id_seq OWNED BY public.claim.claim_id;


--
-- TOC entry 224 (class 1259 OID 16436)
-- Name: found_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.found_item (
    found_item_id integer NOT NULL,
    item_name character varying(100) NOT NULL,
    description character varying(500) NOT NULL,
    found_date date NOT NULL,
    found_location character varying(150) NOT NULL,
    report_date timestamp without time zone DEFAULT CURRENT_DATE NOT NULL,
    storage_location character varying(200),
    status character varying(50) DEFAULT 'Available'::character varying NOT NULL,
    user_id integer NOT NULL,
    category_id integer NOT NULL,
    image_url character varying(500),
    related_lost_item_id integer,
    found_time time without time zone,
    CONSTRAINT chk_found_status CHECK (((status)::text = ANY (ARRAY[('Available'::character varying)::text, ('Claimed'::character varying)::text, ('Returned'::character varying)::text])))
);


ALTER TABLE public.found_item OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16435)
-- Name: found_item_found_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.found_item_found_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.found_item_found_item_id_seq OWNER TO postgres;

--
-- TOC entry 4979 (class 0 OID 0)
-- Dependencies: 223
-- Name: found_item_found_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.found_item_found_item_id_seq OWNED BY public.found_item.found_item_id;


--
-- TOC entry 222 (class 1259 OID 16414)
-- Name: lost_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lost_item (
    lost_item_id integer NOT NULL,
    item_name character varying(100) NOT NULL,
    description character varying(500),
    lost_date date NOT NULL,
    lost_location character varying(100) NOT NULL,
    report_date timestamp without time zone DEFAULT CURRENT_DATE NOT NULL,
    status character varying(20) DEFAULT 'Lost'::character varying NOT NULL,
    user_id integer NOT NULL,
    category_id integer NOT NULL,
    image_url character varying(255),
    CONSTRAINT chk_lost_status CHECK (((status)::text = ANY ((ARRAY['Lost'::character varying, 'Matched'::character varying, 'Returned'::character varying])::text[])))
);


ALTER TABLE public.lost_item OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16413)
-- Name: lost_item_lost_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lost_item_lost_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lost_item_lost_item_id_seq OWNER TO postgres;

--
-- TOC entry 4980 (class 0 OID 0)
-- Dependencies: 221
-- Name: lost_item_lost_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lost_item_lost_item_id_seq OWNED BY public.lost_item.lost_item_id;


--
-- TOC entry 230 (class 1259 OID 16533)
-- Name: notification; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notification (
    notification_id integer NOT NULL,
    message character varying(255) NOT NULL,
    notification_type character varying(50) NOT NULL,
    created_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    user_id integer NOT NULL,
    action_url character varying(255)
);


ALTER TABLE public.notification OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 16532)
-- Name: notification_notification_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notification_notification_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_notification_id_seq OWNER TO postgres;

--
-- TOC entry 4981 (class 0 OID 0)
-- Dependencies: 229
-- Name: notification_notification_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notification_notification_id_seq OWNED BY public.notification.notification_id;


--
-- TOC entry 228 (class 1259 OID 16480)
-- Name: return_record; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.return_record (
    return_id integer NOT NULL,
    return_date timestamp without time zone NOT NULL,
    receiver_name character varying(150) NOT NULL,
    remarks character varying(500),
    claim_id integer NOT NULL,
    handover_location character varying(200)
);


ALTER TABLE public.return_record OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 16479)
-- Name: return_record_return_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.return_record_return_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.return_record_return_id_seq OWNER TO postgres;

--
-- TOC entry 4982 (class 0 OID 0)
-- Dependencies: 227
-- Name: return_record_return_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.return_record_return_id_seq OWNED BY public.return_record.return_id;


--
-- TOC entry 4772 (class 2604 OID 16392)
-- Name: app_user user_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.app_user ALTER COLUMN user_id SET DEFAULT nextval('public.app_user_user_id_seq'::regclass);


--
-- TOC entry 4776 (class 2604 OID 16408)
-- Name: category category_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category ALTER COLUMN category_id SET DEFAULT nextval('public.category_category_id_seq'::regclass);


--
-- TOC entry 4783 (class 2604 OID 16461)
-- Name: claim claim_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim ALTER COLUMN claim_id SET DEFAULT nextval('public.claim_claim_id_seq'::regclass);


--
-- TOC entry 4780 (class 2604 OID 16439)
-- Name: found_item found_item_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.found_item ALTER COLUMN found_item_id SET DEFAULT nextval('public.found_item_found_item_id_seq'::regclass);


--
-- TOC entry 4777 (class 2604 OID 16417)
-- Name: lost_item lost_item_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lost_item ALTER COLUMN lost_item_id SET DEFAULT nextval('public.lost_item_lost_item_id_seq'::regclass);


--
-- TOC entry 4789 (class 2604 OID 16536)
-- Name: notification notification_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification ALTER COLUMN notification_id SET DEFAULT nextval('public.notification_notification_id_seq'::regclass);


--
-- TOC entry 4788 (class 2604 OID 16483)
-- Name: return_record return_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.return_record ALTER COLUMN return_id SET DEFAULT nextval('public.return_record_return_id_seq'::regclass);


--
-- TOC entry 4798 (class 2606 OID 16403)
-- Name: app_user app_user_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_email_key UNIQUE (email);


--
-- TOC entry 4800 (class 2606 OID 16401)
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (user_id);


--
-- TOC entry 4802 (class 2606 OID 16412)
-- Name: category category_category_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category
    ADD CONSTRAINT category_category_name_key UNIQUE (category_name);


--
-- TOC entry 4804 (class 2606 OID 16410)
-- Name: category category_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category
    ADD CONSTRAINT category_pkey PRIMARY KEY (category_id);


--
-- TOC entry 4810 (class 2606 OID 16468)
-- Name: claim claim_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim
    ADD CONSTRAINT claim_pkey PRIMARY KEY (claim_id);


--
-- TOC entry 4808 (class 2606 OID 16446)
-- Name: found_item found_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.found_item
    ADD CONSTRAINT found_item_pkey PRIMARY KEY (found_item_id);


--
-- TOC entry 4806 (class 2606 OID 16424)
-- Name: lost_item lost_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lost_item
    ADD CONSTRAINT lost_item_pkey PRIMARY KEY (lost_item_id);


--
-- TOC entry 4816 (class 2606 OID 16540)
-- Name: notification notification_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification
    ADD CONSTRAINT notification_pkey PRIMARY KEY (notification_id);


--
-- TOC entry 4812 (class 2606 OID 16485)
-- Name: return_record return_record_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.return_record
    ADD CONSTRAINT return_record_pkey PRIMARY KEY (return_id);


--
-- TOC entry 4814 (class 2606 OID 16585)
-- Name: return_record unique_return_claim; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.return_record
    ADD CONSTRAINT unique_return_claim UNIQUE (claim_id);


--
-- TOC entry 4822 (class 2606 OID 16474)
-- Name: claim fk_claim_found_item; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim
    ADD CONSTRAINT fk_claim_found_item FOREIGN KEY (found_item_id) REFERENCES public.found_item(found_item_id);


--
-- TOC entry 4823 (class 2606 OID 16469)
-- Name: claim fk_claim_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim
    ADD CONSTRAINT fk_claim_user FOREIGN KEY (user_id) REFERENCES public.app_user(user_id);


--
-- TOC entry 4819 (class 2606 OID 16452)
-- Name: found_item fk_found_category; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.found_item
    ADD CONSTRAINT fk_found_category FOREIGN KEY (category_id) REFERENCES public.category(category_id);


--
-- TOC entry 4820 (class 2606 OID 16579)
-- Name: found_item fk_found_item_lost_item; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.found_item
    ADD CONSTRAINT fk_found_item_lost_item FOREIGN KEY (related_lost_item_id) REFERENCES public.lost_item(lost_item_id);


--
-- TOC entry 4821 (class 2606 OID 16447)
-- Name: found_item fk_found_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.found_item
    ADD CONSTRAINT fk_found_user FOREIGN KEY (user_id) REFERENCES public.app_user(user_id);


--
-- TOC entry 4817 (class 2606 OID 16430)
-- Name: lost_item fk_lost_category; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lost_item
    ADD CONSTRAINT fk_lost_category FOREIGN KEY (category_id) REFERENCES public.category(category_id);


--
-- TOC entry 4818 (class 2606 OID 16425)
-- Name: lost_item fk_lost_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lost_item
    ADD CONSTRAINT fk_lost_user FOREIGN KEY (user_id) REFERENCES public.app_user(user_id);


--
-- TOC entry 4825 (class 2606 OID 16541)
-- Name: notification fk_notification_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification
    ADD CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES public.app_user(user_id);


--
-- TOC entry 4824 (class 2606 OID 16486)
-- Name: return_record fk_return_claim; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.return_record
    ADD CONSTRAINT fk_return_claim FOREIGN KEY (claim_id) REFERENCES public.claim(claim_id);


-- Completed on 2026-12-06 14:00:32

--
-- PostgreSQL database dump complete
--

\unrestrict b2Vsd68GmBedC9OkMsk04fe0XCThbenFF86oveB2f8YCDLCab9xNuLR52IMbRFV

