import styled from 'styled-components';

export const Page = styled.section`
  display: grid;
  gap: 14px;
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const Board = styled.div`
  overflow: auto;
  border: 1px solid var(--border-color);
  border-radius: 8px;

  svg {
    display: block;
    width: 100%;
    max-height: 75vh;
    touch-action: none;
    user-select: none;
  }
`;

export const PreviewImage = styled.img`
  display: block;
  max-width: 100%;
  max-height: 70vh;
  margin: 0 auto;
`;
