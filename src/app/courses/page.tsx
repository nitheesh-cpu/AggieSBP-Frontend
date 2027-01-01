"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { MotionConfig } from "motion/react";
import { Navigation } from "@/components/navigation";
import { PageBanner } from "@/components/page-banner";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getCourses,
  getDepartmentsInfo,
  type Course,
  type DepartmentsInfo,
} from "@/lib/api";
import {
  Search,
  Filter,
  Users,
  TrendingUp,
  BookOpen,
  Star,
  ChevronLeft,
  ChevronRight,
  Zap,
  Award,
  Loader2,
  Globe,
  Calculator,
  MessageCircle,
  Feather,
  Building,
  Clock,
  GraduationCap,
  Landmark,
  Monitor,
  Palette as PaletteIcon,
  Languages,
  Microscope,
  MapPin,
  Users2,
  Trophy,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "@/components/app-link";
import { Suspense } from "react";
import { track } from "@/lib/analytics";
import { useSearchTracking } from "@/lib/analytics-hooks";
import { useEmptyStateTracking } from "@/lib/use-empty-state-tracking";

const quickFilters = [
  {
    id: "undergraduate",
    label: "100–200 level",
    icon: BookOpen,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "advanced",
    label: "300–400 level",
    icon: TrendingUp,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "graduate",
    label: "Graduate",
    icon: GraduationCap,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "core",
    label: "Core curriculum",
    icon: Award,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "highgpa",
    label: "High GPA (3.5+)",
    icon: Star,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "lowworkload",
    label: "Light difficulty",
    icon: Zap,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "popular",
    label: "Most popular",
    icon: Users,
    color:
      "",
    hoverColor: "",
  },
];

const sectionAttributeFilters = [
  {
    id: "DIST",
    label: "Distance education",
    icon: Monitor,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "HONR",
    label: "Honors",
    icon: Trophy,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KHIS",
    label: "Core American History",
    icon: Landmark,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KCOM",
    label: "Core Communication",
    icon: MessageCircle,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KCRA",
    label: "Core Creative Arts",
    icon: PaletteIcon,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KPLF",
    label: "Core Fed Gov/Pol Sci",
    icon: Building,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KLPC",
    label: "Core Lang- Phil- Culture",
    icon: Languages,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KLPS",
    label: "Core Life/Physical Sci",
    icon: Microscope,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KPLL",
    label: "Core Local Gov/Pol Sci",
    icon: MapPin,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KMTH",
    label: "Core Mathematics",
    icon: Calculator,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KSOC",
    label: "Core Social & Beh Sci",
    icon: Users2,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KHTX",
    label: "Core Texas History",
    icon: Clock,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KUCD",
    label: "Univ Req-Cult Discourse",
    icon: Globe,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "KICD",
    label: "Univ Req-Int'l&Cult Div",
    icon: Globe,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "UCRT",
    label: "Univ Req-Oral Communication",
    icon: MessageCircle,
    color:
      "",
    hoverColor: "",
  },
  {
    id: "UWRT",
    label: "Univ Req-Writing Intensive",
    icon: Feather,
    color:
      "",
    hoverColor: "",
  },
];

function CoursesPageContent() {
  const searchParams = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [allCoursesLoaded, setAllCoursesLoaded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentsInfo | null>(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState(
    searchParams?.get("search") || ""
  );
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState(
    searchParams?.get("department") || "All"
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState(searchParams?.get("difficulty") || "");
  const [minGpa, setMinGpa] = useState<string>(searchParams?.get("min_gpa") || "");
  const [maxGpa, setMaxGpa] = useState<string>(searchParams?.get("max_gpa") || "");
  const [minRating, setMinRating] = useState<string>(searchParams?.get("min_rating") || "");
  const [maxRating, setMaxRating] = useState<string>(searchParams?.get("max_rating") || "");
  // Most-taken first, so the catalog opens on courses with data, not AALO 285
  const [sortBy, setSortBy] = useState("enrollment");
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [selectedQuickFilters, setSelectedQuickFilters] = useState<string[]>(
    []
  );
  const [selectedSectionAttributes, setSelectedSectionAttributes] = useState<
    string[]
  >([]);

  const coursesPerPage = 30;
  const serverSearchMode = debouncedSearchTerm.trim().length > 0;

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Toggle functions for filters
  const toggleQuickFilter = (filterId: string) => {
    track("courses-filter", {
      filter: filterId,
      value: selectedQuickFilters.includes(filterId) ? "off" : "on",
    });
    setSelectedQuickFilters((prev) => {
      const newFilters = prev.includes(filterId)
        ? prev.filter((id) => id !== filterId)
        : [...prev, filterId];
      return newFilters;
    });
  };

  const toggleSectionAttribute = (attributeId: string) => {
    track("courses-filter", {
      filter: `attribute:${attributeId}`,
      value: selectedSectionAttributes.includes(attributeId) ? "off" : "on",
    });
    setSelectedSectionAttributes((prev) => {
      const newAttributes = prev.includes(attributeId)
        ? prev.filter((id) => id !== attributeId)
        : [...prev, attributeId];
      return newAttributes;
    });
  };

  // Cache keys for localStorage
  const CACHE_KEY = "aggie-rmp-all-courses";
  const CACHE_TIMESTAMP_KEY = "aggie-rmp-courses-timestamp";
  const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  // Check if cached data is still valid
  const isCacheValid = () => {
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    if (!timestamp) return false;
    return Date.now() - parseInt(timestamp) < CACHE_DURATION;
  };

  // Load cached courses if available
  const loadCachedCourses = useCallback(async () => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached && isCacheValid()) {
        const parsedCourses = JSON.parse(cached);
        return parsedCourses;
      }
    } catch (error) {
      console.error("Failed to load cached courses:", error);
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(CACHE_TIMESTAMP_KEY);
    }
    return null;
  }, []);

  // Save courses to cache
  const saveCachedCourses = (coursesData: Course[]) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(coursesData));
      localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
    } catch (error) {
      console.error("Failed to save courses to cache:", error);
    }
  };

  // Load departments info
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await getDepartmentsInfo();
        setDepartments(data);
      } catch (err) {
        console.error("Failed to load departments:", err);
      }
    };

    loadDepartments();
  }, []);

  // Progressive loading: first 30 courses, then all courses
  useEffect(() => {
    if (serverSearchMode) return;

    const loadCourses = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cachedCourses = await loadCachedCourses();
        if (cachedCourses && cachedCourses.length > 30) {
          setCourses(cachedCourses);
          setAllCourses(cachedCourses);
          setAllCoursesLoaded(true);
          setLoading(false);
          return;
        }

        // Load first 30 courses quickly
        const initialCourses = await getCourses({ limit: 30 });
        setCourses(initialCourses);
        setLoading(false);

        // Load all courses in background
        setIsLoadingAll(true);
        const allCoursesData = await getCourses({ limit: 5000 });

        // Update with all courses
        setCourses(allCoursesData);
        setAllCourses(allCoursesData);
        setAllCoursesLoaded(true);
        setIsLoadingAll(false);

        // Cache the results
        saveCachedCourses(allCoursesData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load courses");
        console.error("Failed to load courses:", err);
        setLoading(false);
        setIsLoadingAll(false);
      }
    };

    loadCourses();
  }, [loadCachedCourses, serverSearchMode]);

  // Industry-standard approach: debounced server-side search to avoid missing
  // results when the full dataset is not loaded on the client yet.
  useEffect(() => {
    if (!serverSearchMode) return;

    let cancelled = false;

    const searchCourses = async () => {
      try {
        setIsLoadingAll(true);
        setError(null);
        setCurrentPage(1);

        const results = await getCourses({
          search: debouncedSearchTerm,
          department:
            selectedDepartment !== "All" ? selectedDepartment : undefined,
          limit: 5000,
        });

        if (cancelled) return;

        setCourses(results);
        setAllCourses(results);
        setAllCoursesLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to search courses");
        }
      } finally {
        if (!cancelled) setIsLoadingAll(false);
      }
    };

    void searchCourses();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearchTerm, selectedDepartment, serverSearchMode]);

  // Filter and search logic
  const filteredAndSearchedCourses = useMemo(() => {
    const dataToFilter = serverSearchMode
      ? courses
      : allCoursesLoaded
        ? allCourses
        : courses;

    const filtered = dataToFilter.filter((course) => {
      const notNull = course !== null;

      // Text search happens on the server (serverSearchMode), which also
      // matches codes typed without a space ("ACCT327"). Re-checking the text
      // here would drop those results, since codes are stored as "ACCT 327".

      const matchesDepartment =
        !selectedDepartment ||
        selectedDepartment === "All" ||
        course.department.name === selectedDepartment;

      const matchesDifficulty =
        !selectedDifficulty || course.difficulty === selectedDifficulty;

      const matchesMinGpa = !minGpa || course.avgGPA >= parseFloat(minGpa);

      const matchesMaxGpa = !maxGpa || course.avgGPA <= parseFloat(maxGpa);

      const matchesMinRating =
        !minRating ||
        (course.rating != null && course.rating >= parseFloat(minRating));

      const matchesMaxRating =
        !maxRating ||
        (course.rating != null && course.rating <= parseFloat(maxRating));

      // Quick filters logic
      let matchesQuickFilters = true;
      if (selectedQuickFilters.length > 0) {
        matchesQuickFilters = selectedQuickFilters.some((filterId) => {
          switch (filterId) {
            case "undergraduate":
              return course.tags.some((tag) =>
                tag.toLowerCase().includes("undergraduate")
              );
            case "advanced":
              return course.tags.some((tag) =>
                tag.toLowerCase().includes("advanced")
              );
            case "graduate":
              return course.tags.some(
                (tag) => tag.toLowerCase() === "graduate"
              );
            case "core":
              return course.sectionAttributes.some(
                (attr) =>
                  attr.includes("KHIS") ||
                  attr.includes("KCOM") ||
                  attr.includes("KCRA") ||
                  attr.includes("KPLF") ||
                  attr.includes("KLPC") ||
                  attr.includes("KLPS") ||
                  attr.includes("KPLL") ||
                  attr.includes("KMTH") ||
                  attr.includes("KSOC") ||
                  attr.includes("KHTX")
              );
            case "highgpa":
              return course.avgGPA !== -1 && course.avgGPA >= 3.5;
            case "lowworkload":
              return course.difficulty === "Light";
            case "popular":
              return course.enrollment >= 500;
            default:
              return false;
          }
        });
      }

      // Section attributes logic
      let matchesSectionAttributes = true;
      if (selectedSectionAttributes.length > 0) {
        matchesSectionAttributes = selectedSectionAttributes.some((attrId) =>
          course.sectionAttributes.some((attr) => attr.includes(attrId))
        );
      }

      return (
        notNull &&
        matchesDepartment &&
        matchesDifficulty &&
        matchesMinGpa &&
        matchesMaxGpa &&
        matchesMinRating &&
        matchesMaxRating &&
        matchesQuickFilters &&
        matchesSectionAttributes
      );
    });

    // Sort the filtered courses
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "gpa":
          return b.avgGPA - a.avgGPA;
        case "difficulty": {
          const difficultyOrder: { [key: string]: number } = {
            Light: 1,
            Moderate: 2,
            Challenging: 3,
            Intensive: 4,
            Rigorous: 5,
          };
          return (
            (difficultyOrder[a.difficulty] || 0) -
            (difficultyOrder[b.difficulty] || 0)
          );
        }
        case "enrollment":
          return b.enrollment - a.enrollment;
        case "rating":
          // Courses without reviews go last instead of counting as 0.
          return (b.rating ?? -1) - (a.rating ?? -1);
        default:
          return a.code.localeCompare(b.code);
      }
    });

    return filtered;
  }, [
    courses,
    allCourses,
    allCoursesLoaded,
    serverSearchMode,
    selectedDepartment,
    selectedDifficulty,
    minGpa,
    maxGpa,
    minRating,
    maxRating,
    selectedQuickFilters,
    selectedSectionAttributes,
    sortBy,
  ]);

  useSearchTracking(
    "courses",
    searchTerm,
    filteredAndSearchedCourses.length,
    searchTerm !== debouncedSearchTerm || isLoadingAll || !!error,
  );

  useEmptyStateTracking(
    "courses",
    !loading &&
      !isLoadingAll &&
      !error &&
      searchTerm === debouncedSearchTerm &&
      filteredAndSearchedCourses.length === 0,
  );

  const filteredCourses = filteredAndSearchedCourses;

  // Back to the first page when the search, a filter or the sort changes.
  // Keyed on the inputs, not on the array: the background load of the full
  // catalog swaps the array without the user changing anything.
  useEffect(() => {
    setCurrentPage(1);
  }, [
    debouncedSearchTerm,
    selectedDepartment,
    selectedDifficulty,
    minGpa,
    maxGpa,
    minRating,
    maxRating,
    selectedQuickFilters,
    selectedSectionAttributes,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCourses.length / coursesPerPage)
  );

  // Pagination
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * coursesPerPage,
    currentPage * coursesPerPage
  );

  // Show whatever is loaded (the 30-course preview while the full catalog
  // loads in the background). A server search in flight would show the
  // previous query's results, so that case keeps the spinner.
  const showCourseGrid =
    paginatedCourses.length > 0 && !(isLoadingAll && serverSearchMode);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    track("courses-page", { page });
  };

  // A search that finds nothing is often just the filters ("hist 225" with a
  // core-curriculum filter on), so the empty state offers to clear them.
  const activeFilterCount =
    (selectedDepartment && selectedDepartment !== "All" ? 1 : 0) +
    selectedQuickFilters.length +
    selectedSectionAttributes.length +
    [selectedDifficulty, minGpa, maxGpa, minRating, maxRating].filter(Boolean).length;

  const clearFilters = () => {
    track("courses-filter", { filter: "clear", value: String(activeFilterCount) });
    setSelectedDepartment("All");
    setSelectedQuickFilters([]);
    setSelectedSectionAttributes([]);
    setSelectedDifficulty("");
    setMinGpa("");
    setMaxGpa("");
    setMinRating("");
    setMaxRating("");
  };

  // Get statistics from departments_info API
  const avgGPA = departments?.summary.overall_avg_gpa ?? null;
  const totalCoursesCount = departments?.summary.total_courses || 0;
  const totalProfessors = departments?.summary.total_professors || 0;
  const totalDepartments = departments?.summary.total_departments || 0;

  // Top 15 departments by course count (from SQL query)
  const topDepartments = [
    "ACCT - Accounting",
    "MATH - Mathematics",
    "MEEN - Mechanical Engineering",
    "CSCE - Computer Sci & Engr",
    "BUAD - Business Administration",
    "CVEN - Civil Engineering",
    "CHEM - Chemistry",
    "FINC - Finance",
    "STAT - Statistics",
    "COSC - Construction Science",
    "PHAR - Pharmacy",
    "NURS - Nursing",
    "PETE - Petroleum Engineering",
    "ECON - Economics",
    "ANSC - Animal Science",
  ];
  const departmentNames = ["All", ...topDepartments];

  // Show initial loading screen only for initial page load
  if (loading) {
    return (
      <MotionConfig
        reducedMotion="user"
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className="min-h-dvh relative"
          style={{
            background: "var(--app-bg-gradient)",
          }}
        >

          <Navigation variant="glass" />
          <main className="pt-24 pb-20 relative z-10">
            <div className="max-w-7xl mx-auto px-6">
              <Card className="p-8 bg-card border-border">
                <div className="text-center text-text-body">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-text-muted" />
                  Loading courses...
                </div>
              </Card>
            </div>
          </main>
          <Footer />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="min-h-dvh relative"
        style={{
          background: "var(--app-bg-gradient)",
        }}
      >

        <Navigation variant="glass" />

        <PageBanner
          title="Texas A&M course GPA and grade distributions"
          subtitle="Search by course code or name to find historical grades, average GPA and professor ratings."
        >
          <div className="relative">
            <Search strokeWidth={1.5} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted w-[18px] h-[18px]" />
            {(searchTerm !== debouncedSearchTerm || isLoadingAll) && (
              <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-text-muted" />
            )}
            <Input
              type="text"
              aria-label="Search courses by code or title"
              placeholder="Search by code or title"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-12 rounded-xl border border-transparent bg-card shadow-lg pl-12 pr-10 text-base text-text-heading transition-colors placeholder:text-text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
            />
          </div>
        </PageBanner>

        <main className="relative z-10 pb-20 pt-5 sm:pt-8">
          {/* Error Message */}
          {error && (
            <div className="max-w-7xl mx-auto px-6 mb-8">
              <Card role="alert" className="p-8 rounded-2xl shadow-none border-border bg-card">
                <div className="text-center">
                  <div className="text-text-heading font-medium mb-2">
                    Error loading courses
                  </div>
                  <div className="text-sm text-text-body">{error}</div>
                </div>
              </Card>
            </div>
          )}

          <div className="mx-auto mb-5 max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                aria-expanded={filtersExpanded}
                aria-controls="catalog-filters"
                onClick={() => {
                  setFiltersExpanded(!filtersExpanded);
                  track("courses-filter", {
                    filter: "panel",
                    value: filtersExpanded ? "closed" : "open",
                  });
                }}
              >
                <Filter strokeWidth={1.5} className="h-4 w-4" aria-hidden />
                Filters
                {activeFilterCount > 0 && <span className="text-accent">({activeFilterCount})</span>}
                {filtersExpanded ? (
                  <ChevronUp strokeWidth={1.5} className="h-4 w-4" aria-hidden />
                ) : (
                  <ChevronDown strokeWidth={1.5} className="h-4 w-4" aria-hidden />
                )}
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-muted">Sort</span>
                <Select
                  value={sortBy}
                  onValueChange={(value) => {
                    setSortBy(value);
                    track("courses-filter", { filter: "sort", value });
                  }}
                >
                  <SelectTrigger aria-label="Sort courses" className="w-36 sm:w-48 bg-canvas border-border text-text-body dark:bg-card dark:text-text-heading">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-canvas border-border text-text-body dark:bg-card dark:text-text-heading">
                    <SelectItem value="code">Course code</SelectItem>
                    <SelectItem value="gpa">Average GPA</SelectItem>
                    <SelectItem value="difficulty">Difficulty</SelectItem>
                    <SelectItem value="enrollment">Most taken</SelectItem>
                    <SelectItem value="rating">Professor rating</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card
              id="catalog-filters"
              className={`mt-3 gap-5 rounded-xl border-border bg-card p-4 shadow-none sm:p-5 ${filtersExpanded ? "" : "hidden"}`}
            >
              <div>
                <h2 className="mb-2 text-sm font-medium text-text-heading">Quick filters</h2>
                <div className="flex flex-wrap gap-2">
                  {quickFilters.map((filter) => {
                    const Icon = filter.icon;
                    return (
                      <Button
                        key={filter.id}
                        variant="outline"
                        size="sm"
                        aria-pressed={selectedQuickFilters.includes(filter.id)}
                        onClick={() => toggleQuickFilter(filter.id)}
                        className={`${
                          selectedQuickFilters.includes(filter.id)
                            ? "border-transparent bg-maroon-band text-on-maroon hover:bg-maroon-band"
                            : "border-border hover:bg-button-hover dark:bg-card dark:text-text-heading dark:hover:bg-raised dark:hover:text-text-heading"
                        } transition-colors duration-150`}
                      >
                        <Icon strokeWidth={1.5} className="w-4 h-4" />
                        {filter.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Section Attribute Filters */}
              <div>
                <h2 className="mb-2 text-sm font-medium text-text-heading">
                  Section attributes
                </h2>
                <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto md:max-h-none md:overflow-visible">
                  {sectionAttributeFilters.map((filter) => {
                    const Icon = filter.icon;
                    return (
                      <Button
                        key={filter.id}
                        variant="outline"
                        size="sm"
                        aria-pressed={selectedSectionAttributes.includes(filter.id)}
                        onClick={() => toggleSectionAttribute(filter.id)}
                        className={`${
                          selectedSectionAttributes.includes(filter.id)
                            ? "border-transparent bg-maroon-band text-on-maroon hover:bg-maroon-band"
                            : "border-border hover:bg-button-hover dark:bg-card dark:text-text-heading dark:hover:bg-raised dark:hover:text-text-heading"
                        } transition-colors duration-150 flex-shrink-0`}
                      >
                        <Icon strokeWidth={1.5} className="w-4 h-4" />
                        {filter.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Department Filter */}
              <div>
                <h2 className="mb-2 text-sm font-medium text-text-heading">
                  Departments
                </h2>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto md:max-h-none md:overflow-visible">
                  {departmentNames.map((deptName) => (
                    <Button
                      key={deptName}
                      variant="outline"
                      size="sm"
                      aria-pressed={selectedDepartment === deptName}
                      className={`h-7 cursor-pointer px-2.5 font-mono transition-colors duration-150 flex-shrink-0 ${
                        selectedDepartment === deptName
                          ? "border-transparent bg-maroon-band text-on-maroon"
                          : "border-border hover:bg-button-hover dark:bg-card dark:text-text-heading dark:hover:bg-raised"
                      }`}
                      onClick={() => {
                        setSelectedDepartment(deptName);
                        track("courses-filter", {
                          filter: "department",
                          value: deptName.split(" - ")[0],
                        });
                      }}
                    >
                      {deptName}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Courses Grid */}
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p role="status" className="sr-only">
              {!showCourseGrid && isLoadingAll
                ? "Loading courses"
                : showCourseGrid && isLoadingAll
                  ? `Showing the first ${filteredCourses.length.toLocaleString()} courses. Loading all courses.`
                  : !error && `${filteredCourses.length.toLocaleString()} courses found. Page ${currentPage} of ${Math.max(totalPages, 1)}.`}
            </p>
            {!showCourseGrid && isLoadingAll ? (
              <div className="text-center py-12">
                <Loader2 strokeWidth={1.5} className="h-6 w-6 animate-spin mx-auto mb-3 text-text-muted" />
                <div className="text-sm text-text-body">Loading courses</div>
              </div>
            ) : (
              <>
              {isLoadingAll && (
                <p aria-hidden className="mb-3 flex items-center gap-2 text-sm text-text-muted">
                  <Loader2 strokeWidth={1.5} className="h-4 w-4 animate-spin" aria-hidden />
                  Loading all courses
                </p>
              )}
              <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
                {paginatedCourses.map((course, i) => (
                  <div key={course.id} className="min-w-0">
                    <Card className="group relative h-full gap-0 overflow-hidden border-border bg-card p-0 shadow-none transition-colors duration-150 hover:border-maroon-edge">
                      {/* Header: the course, its department and how its professors rate */}
                      <div className="flex items-start justify-between gap-3 px-5 pt-5">
                        <div className="min-w-0">
                          <h2 className="font-mono text-lg font-medium leading-6 text-text-heading">
                            {course.code}
                          </h2>
                          <p
                            className="mt-0.5 truncate text-xs text-text-muted"
                            title={course.department.name}
                          >
                            {course.department.name.replace(/^[A-Z]{3,4}\s*-\s*/, "")}
                          </p>
                        </div>
                        {course.rating != null && (
                          <div
                            className="flex shrink-0 flex-col items-end"
                            title="Average RateMyProfessor rating of the professors who teach this course"
                          >
                            <span className="font-mono text-base leading-6 text-accent">
                              {course.rating.toFixed(1)}
                              <span className="text-xs text-text-muted">/5</span>
                            </span>
                            <span className="text-xs text-text-muted">prof rating</span>
                          </div>
                        )}
                      </div>

                      <CardContent className="flex flex-1 flex-col px-5 pb-5 pt-3">
                        <p className="line-clamp-2 text-sm leading-5 text-text-body">
                          {course.name}
                        </p>

                        {/* GPA meter on the 0-4 scale */}
                        <div className="mt-4">
                          <div className="flex items-baseline justify-between">
                            <span className="text-xs text-text-muted">Average GPA</span>
                            <span className="font-mono text-base text-text-heading">
                              {course.avgGPA !== -1 ? course.avgGPA.toFixed(2) : "—"}
                            </span>
                          </div>
                          <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
                            {course.avgGPA !== -1 && (
                              <span
                                className="absolute inset-y-0 left-0 rounded-full bg-accent"
                                style={{ width: `${Math.min(course.avgGPA / 4, 1) * 100}%` }}
                              />
                            )}
                          </div>
                        </div>

                        <p className="mb-4 mt-3 font-mono text-xs text-text-muted">
                          {course.credits} {course.credits === 1 ? "credit" : "credits"}
                          {course.sections > 0 && (
                            <span title="Sections in the latest College Station term">
                              {" · "}
                              {course.sections} {course.sections === 1 ? "section" : "sections"}
                              <span className="sr-only"> in the latest College Station term</span>
                            </span>
                          )}
                        </p>

                        <div className="mt-auto border-t border-border pt-3">
                            <Link
                              href={`/course/${course.code.replace(/\s+/g, "")}`}
                              aria-label={`View details for ${course.code}`}
                              onClick={() => {
                                if (debouncedSearchTerm.trim()) {
                                  track("search-pick", {
                                    from: "courses",
                                    position: (currentPage - 1) * coursesPerPage + i + 1,
                                  });
                                }
                              }}
                              className="inline-flex items-center gap-1 text-sm text-text-body transition-colors duration-150 after:absolute after:inset-0 after:rounded-xl group-hover:text-text-heading"
                            >
                              View details
                              <ChevronRight strokeWidth={1.5} className="w-4 h-4" />
                            </Link>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
              </>
            )}

            {/* Pagination */}
            {showCourseGrid && totalPages > 1 && (
              <nav aria-label="Course results pages" className="flex items-center justify-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(Math.max(currentPage - 1, 1))}
                  disabled={currentPage === 1}
                  className="border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>

                <div className="flex flex-wrap items-center justify-center gap-1">
                  {/* Smart pagination logic */}
                  {(() => {
                    const maxVisible = 7; // Maximum number of page buttons to show
                    const halfVisible = Math.floor(maxVisible / 2);
                    let startPage = Math.max(1, currentPage - halfVisible);
                    const endPage = Math.min(
                      totalPages,
                      startPage + maxVisible - 1
                    );

                    // Adjust start if we're near the end
                    if (endPage - startPage < maxVisible - 1) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }

                    const pages = [];

                    // First page + ellipsis
                    if (startPage > 1) {
                      pages.push(
                        <Button
                          key={1}
                          variant="outline"
                          size="sm"
                          onClick={() => goToPage(1)}
                          aria-label="Page 1"
                          className="border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                        >
                          1
                        </Button>
                      );
                      if (startPage > 2) {
                        pages.push(
                          <span
                            key="start-ellipsis"
                            className="px-2 text-text-muted"
                          >
                            ...
                          </span>
                        );
                      }
                    }

                    // Main page range
                    for (let page = startPage; page <= endPage; page++) {
                      pages.push(
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(page)}
                          aria-label={`Page ${page}`}
                          aria-current={currentPage === page ? "page" : undefined}
                          className={
                            currentPage === page
                              ? "bg-maroon-band text-on-maroon"
                              : "border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                          }
                        >
                          {page}
                        </Button>
                      );
                    }

                    // Last page + ellipsis
                    if (endPage < totalPages) {
                      if (endPage < totalPages - 1) {
                        pages.push(
                          <span
                            key="end-ellipsis"
                            className="px-2 text-text-muted"
                          >
                            ...
                          </span>
                        );
                      }
                      pages.push(
                        <Button
                          key={totalPages}
                          variant="outline"
                          size="sm"
                          onClick={() => goToPage(totalPages)}
                          aria-label={`Page ${totalPages}`}
                          className="border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                        >
                          {totalPages}
                        </Button>
                      );
                    }

                    return pages;
                  })()}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(Math.min(currentPage + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>

                {/* Page info */}
                <div className="text-sm text-text-muted dark:text-text-body ml-4">
                  Page {currentPage} of {totalPages} (
                  {filteredCourses.length.toLocaleString()} courses)
                </div>
              </nav>
            )}

            {!error && !isLoadingAll && filteredCourses.length === 0 && (
              <div className="text-center py-16">
                <Search strokeWidth={1.5} className="w-6 h-6 text-text-muted mx-auto mb-3" aria-hidden />
                <h2 className="text-2xl font-medium text-text-heading mb-2">
                  No courses found
                </h2>
                {activeFilterCount > 0 ? (
                  <>
                    <p className="text-text-body">
                      {activeFilterCount === 1 ? "A filter is" : `${activeFilterCount} filters are`}{" "}
                      on{searchTerm.trim() ? `, which may be hiding "${searchTerm.trim()}"` : ""}.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearFilters}
                      className="mt-4 border-border bg-canvas text-text-body hover:bg-button-hover dark:bg-card dark:hover:bg-raised"
                    >
                      Clear filters
                    </Button>
                  </>
                ) : (
                  <p className="text-text-body">
                    Check the spelling, or search by course code (CSCE 121) or title.
                  </p>
                )}
              </div>
            )}
          </div>
          {departments && (
            <section aria-labelledby="catalog-stats" className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
              <h2 id="catalog-stats" className="text-xl font-medium text-text-heading">
                Recent grade records
              </h2>
              <p className="mt-1 text-sm text-text-body">
                GPA and teaching activity in the four most recent semesters with grade data.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: "Courses with grade data", value: totalCoursesCount.toLocaleString("en-US") },
                  { label: "Avg. department GPA", value: avgGPA != null ? avgGPA.toFixed(2) : "—" },
                  { label: "Professor counts across departments", value: totalProfessors.toLocaleString("en-US") },
                  { label: "Departments in directory", value: totalDepartments.toLocaleString("en-US") },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-xl border border-border bg-card p-4">
                    <dt className="text-sm text-text-body">{label}</dt>
                    <dd className="mt-2 font-mono text-xl font-medium text-accent">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <CourseGradesGuide />
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}

function CourseGradesGuide() {
  return (
    <section className="mx-auto mt-12 max-w-3xl space-y-3 px-4 text-text-body sm:px-6" aria-labelledby="course-grades-guide">
      <h2 id="course-grades-guide" className="text-xl font-semibold text-text-heading">How to look up historical TAMU course grades</h2>
      <p>
        Search by course code or title and open a course to see its historical average GPA and
        grade breakdown where available. Check the instructor’s grade history for that course
        when choosing between sections.
      </p>
      <p>
        Try <Link href="/course/MATH151" className="text-accent underline">MATH 151</Link>
        {" or "}
        <Link href="/course/HIST226" className="text-accent underline">HIST 226</Link>.
        Then use <Link href="/compare" className="text-accent underline">Compare</Link> to put courses
        side by side. AggieSB+ uses public Texas A&amp;M grade data via anex.us.
      </p>
    </section>
  );
}

export default function CoursesPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-dvh relative"
          style={{ background: "var(--app-bg-gradient)" }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: "var(--app-bg-ambient)" }}
          />
          <Navigation variant="glass" />
          <PageBanner
            title="Texas A&M course GPA and grade distributions"
            subtitle="Search by course code or name to find historical grades, average GPA and professor ratings."
          />
          <main className="relative z-10 pb-20">
            <div className="max-w-7xl mx-auto px-6">
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-text-muted" />
                <div className="text-text-body">Loading courses...</div>
              </div>
            </div>
            <CourseGradesGuide />
          </main>
          <Footer />
        </div>
      }
    >
      <CoursesPageContent />
    </Suspense>
  );
}
