import { Student, ClassModel } from '../types';

/**
 * Normalizes a class identifier or name for resilient comparison.
 * e.g. "X AKL 1", "X-AKL-1", "x akl 1", "XAKL1" all normalize to "xakl1"
 */
export function normalizeClassKey(str: string | undefined | null): string {
  if (!str) return '';
  return str.trim().toLowerCase().replace(/[\s\-_./\\]/g, '');
}

/**
 * Resilient check to see if a student belongs to a specific class.
 * Handles matching by ID, name, case variations, whitespace, and formatting differences.
 */
export function isStudentInClass(
  student: Student | undefined | null,
  targetClass: ClassModel | string | undefined | null
): boolean {
  if (!student || !targetClass) return false;

  const targetId = typeof targetClass === 'string' ? targetClass : targetClass.id;
  const targetName = typeof targetClass === 'string' ? targetClass : targetClass.name;

  const sClassId = (student.classId || '').trim();
  const sClassName = (student.className || '').trim();

  // 1. Direct ID match
  if (targetId && sClassId && sClassId === targetId) return true;

  // 2. Direct Name match
  if (targetName && sClassName && sClassName.toLowerCase() === targetName.toLowerCase()) return true;

  // 3. Cross ID-to-Name match (e.g. if classId was saved as class name)
  if (targetName && sClassId && sClassId.toLowerCase() === targetName.toLowerCase()) return true;
  if (targetId && sClassName && sClassName === targetId) return true;

  // 4. Normalized key match (stripping spaces, hyphens, etc.)
  const normSId = normalizeClassKey(sClassId);
  const normSName = normalizeClassKey(sClassName);
  const normTId = normalizeClassKey(targetId);
  const normTName = normalizeClassKey(targetName);

  if (normTId && (normTId === normSId || normTId === normSName)) return true;
  if (normTName && (normTName === normSName || normTName === normSId)) return true;

  return false;
}

/**
 * Filter students belonging to a target class
 */
export function getStudentsInClass(
  students: Student[],
  targetClass: ClassModel | string | undefined | null
): Student[] {
  if (!targetClass) return [];
  return students.filter((s) => isStudentInClass(s, targetClass));
}
